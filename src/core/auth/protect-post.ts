import { randomUUID } from 'node:crypto';
import { after } from 'next/server';
import { and, eq, gt, lte } from 'drizzle-orm';
import { z } from 'zod';

import { dbPostgres } from '@/core/db';
import { envConfigs } from '@/config';
import { verification } from '@/config/db/schema.postgres';

import {
  confirmAccountEmailChange,
  requestAccountEmailChange,
} from './account-email';
import { challengeConfigured, verifyChallenge } from './challenge';
import type { getAuth } from './index';
import { notifyPasswordChange } from './password-notice';
import {
  clearLoginAttempts,
  HOUR,
  mailLimits,
  MINUTE,
  reserveLimits,
  securityKey,
  sourceIp,
} from './security-limits';
import {
  challengeRequired,
  rateLimited,
  securityError,
} from './security-response';

const recoveryEndpoints = new Set([
  '/request-password-reset',
  '/forget-password',
]);
const sensitive = new Set([
  ...recoveryEndpoints,
  '/reset-password',
  '/set-password',
  '/change-password',
  '/sign-in/email',
  '/change-email',
  '/confirm-account-email',
]);

function normalizedEmail(value: unknown) {
  const result = z
    .string()
    .trim()
    .toLowerCase()
    .max(254)
    .email()
    .safeParse(value);
  return result.success ? result.data : null;
}

function invalidToken() {
  return securityError(
    400,
    'INVALID_TOKEN',
    'This link is invalid or expired.'
  );
}

async function passwordLimit(userId: string) {
  const quota = await reserveLimits([
    {
      key: securityKey('password-change', userId),
      windowMs: 5 * MINUTE,
      max: 3,
    },
  ]);
  return quota.retryAfter ? rateLimited(quota.retryAfter) : null;
}

export async function protectAuthPost(
  request: Request,
  getAuthForRequest: typeof getAuth,
  forward: (request: Request) => Promise<Response>
) {
  const url = new URL(request.url);
  const endpoint = decodeURIComponent(url.pathname)
    .slice('/api/auth'.length)
    .replace(/\/+/g, '/')
    .replace(/\/$/, '');
  if (!sensitive.has(endpoint)) return forward(request);

  if (request.headers.get('origin') !== url.origin) {
    return securityError(
      403,
      'INVALID_ORIGIN',
      'Open the website and try again.'
    );
  }
  let input: unknown;
  try {
    input = await request.clone().json();
  } catch {
    return securityError(400, 'INVALID_REQUEST', 'Invalid request.');
  }
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return securityError(400, 'INVALID_REQUEST', 'Invalid request.');
  }
  const body = input as Record<string, unknown>;
  const ip = sourceIp(request);

  if (request.headers.has('x-captcha-response')) {
    const quota = await reserveLimits([
      { key: securityKey('challenge-ip', ip), windowMs: MINUTE, max: 35 },
    ]);
    if (quota.retryAfter) return rateLimited(quota.retryAfter);
  }

  if (endpoint === '/sign-in/email') {
    const email = normalizedEmail(body.email);
    if (!email)
      return securityError(
        400,
        'INVALID_EMAIL',
        'Enter a valid email address.'
      );
    const key = securityKey('login-account-ip', JSON.stringify([email, ip]));
    const quota = await reserveLimits(
      [
        {
          key,
          windowMs: 10 * MINUTE,
          max: 10,
          minIntervalMs: (count) =>
            count >= 3 ? Math.min(60, 2 ** (count - 2)) * 1000 : 0,
          challengeAfter: challengeConfigured() ? 3 : undefined,
        },
        { key: securityKey('login-ip', ip), windowMs: MINUTE, max: 30 },
      ],
      request.headers.has('x-captcha-response') &&
        (await verifyChallenge(request, 'login', ip))
    );
    if (quota.retryAfter) return rateLimited(quota.retryAfter);
    if (quota.needsChallenge) return challengeRequired();
    const response = await forward(request);
    if (response.ok) after(() => clearLoginAttempts(key, quota.at));
    return response;
  }

  if (recoveryEndpoints.has(endpoint)) {
    const email = normalizedEmail(body.email);
    if (!email)
      return securityError(
        400,
        'INVALID_EMAIL',
        'Enter a valid email address.'
      );
    if (!(await verifyChallenge(request, 'recovery', ip)))
      return challengeRequired();
    const quota = await reserveLimits(mailLimits(email, ip));
    if (!quota.retryAfter) {
      const locale = body.locale === 'zh' ? '/zh' : '';
      const redirectTo = new URL(
        locale + '/recover-password',
        envConfigs.auth_url || envConfigs.app_url
      ).toString();
      const resetRequest = new Request(request, {
        body: JSON.stringify({ email, redirectTo }),
      });
      // Lookup and delivery both happen after the generic response.
      after(async () => {
        try {
          const response = await forward(resetRequest);
          if (!response.ok)
            console.warn('[auth-security] reset request processing failed');
        } catch {
          console.warn('[auth-security] reset request processing failed');
        }
      });
    }
    return Response.json(
      { status: true },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  }

  if (endpoint === '/change-email') {
    const email = normalizedEmail(body.newEmail);
    if (!email)
      return securityError(
        400,
        'INVALID_EMAIL',
        'Enter a valid email address.'
      );
    return requestAccountEmailChange(
      request,
      await getAuthForRequest(),
      body,
      email
    );
  }

  if (endpoint === '/confirm-account-email') {
    if (typeof body.token !== 'string' || !/^[a-f0-9]{64}$/.test(body.token))
      return invalidToken();
    return confirmAccountEmailChange(request, body.token);
  }

  if (endpoint === '/reset-password') {
    const quota = await reserveLimits([
      { key: securityKey('reset-submit-ip', ip), windowMs: MINUTE, max: 30 },
    ]);
    if (quota.retryAfter) return rateLimited(quota.retryAfter);
    const token = body.token || url.searchParams.get('token');
    if (typeof token !== 'string' || !/^[a-zA-Z0-9_-]{16,128}$/.test(token))
      return invalidToken();
    const database = dbPostgres();
    const [reset] = await database
      .select({ userId: verification.value })
      .from(verification)
      .where(
        and(
          eq(verification.identifier, 'reset-password:' + token),
          gt(verification.expiresAt, new Date())
        )
      );
    if (!reset) return invalidToken();
    const limited = await passwordLimit(reset.userId);
    if (limited) return limited;

    // Serialize use of the same token across instances without holding a DB
    // connection while Better Auth does its own database work.
    const lock = securityKey('reset-in-progress', token);
    const owner = randomUUID();
    await database
      .delete(verification)
      .where(
        and(eq(verification.id, lock), lte(verification.expiresAt, new Date()))
      );
    const claim = await database
      .insert(verification)
      .values({
        id: lock,
        identifier: lock,
        value: owner,
        expiresAt: new Date(Date.now() + 10 * MINUTE),
      })
      .onConflictDoNothing()
      .returning({ id: verification.id });
    if (!claim.length) return invalidToken();
    try {
      return await forward(request);
    } finally {
      await database
        .delete(verification)
        .where(and(eq(verification.id, lock), eq(verification.value, owner)))
        .catch(() => console.warn('[auth-security] reset lock cleanup failed'));
    }
  }

  const auth = await getAuthForRequest();
  const signedIn = await auth.api.getSession({
    headers: request.headers,
    query: { disableCookieCache: true },
  });
  if (!signedIn)
    return securityError(401, 'UNAUTHORIZED', 'Sign in to continue.');
  const limited = await passwordLimit(signedIn.user.id);
  if (limited) return limited;
  const response = await forward(
    new Request(request, {
      body: JSON.stringify({ ...body, revokeOtherSessions: true }),
    })
  );
  if (response.ok) after(() => notifyPasswordChange(signedIn.user.email));
  return response;
}
