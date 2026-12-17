import { randomBytes } from 'node:crypto';
import { and, eq, gt, like, ne } from 'drizzle-orm';

import { dbPostgres } from '@/core/db';
import { envConfigs } from '@/config';
import {
  account,
  session,
  user,
  verification,
} from '@/config/db/schema.postgres';
import { getAllConfigs } from '@/shared/models/config';
import {
  getEmailService,
  isMailDeliveryConfigured,
} from '@/shared/services/email';

import { verifyChallenge } from './challenge';
import type { getAuth } from './index';
import {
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

type Auth = Awaited<ReturnType<typeof getAuth>>;
type EmailChange = {
  userId: string;
  oldEmail: string;
  newEmail: string;
  stage: 'old' | 'new';
  locale: 'en' | 'zh';
};

function confirmationLink(change: EmailChange, token: string) {
  const path = (change.locale === 'zh' ? '/zh' : '') + '/confirm-account-email';
  const link = new URL(path, envConfigs.auth_url || envConfigs.app_url);
  link.hash = new URLSearchParams({ token }).toString();
  link.searchParams.set('stage', change.stage);
  return link.toString();
}

async function sendConfirmation(
  service: Awaited<ReturnType<typeof getEmailService>>,
  change: EmailChange,
  token: string
) {
  const result = await service.sendEmail({
    to: change.stage === 'old' ? change.oldEmail : change.newEmail,
    subject:
      change.stage === 'old'
        ? '批准更换邮箱 / Approve email change'
        : '验证新邮箱 / Verify your new email',
    text: `账户邮箱变更为 ${change.newEmail} / Confirm the change to ${change.newEmail}.\n链接 30 分钟内有效 / The link expires in 30 minutes.\n\n${confirmationLink(change, token)}`,
  });
  if (!result.success) {
    console.warn('[auth-security] email change delivery failed');
    throw new Error('Email delivery failed');
  }
}

const badLink = () =>
  securityError(400, 'INVALID_TOKEN', 'This email link is invalid or expired.');
const changed = () =>
  securityError(
    409,
    'EMAIL_CHANGE_UNAVAILABLE',
    'Unable to use this email address.'
  );

export async function requestAccountEmailChange(
  request: Request,
  auth: Auth,
  body: Record<string, unknown>,
  newEmail: string
) {
  const signedIn = await auth.api.getSession({
    headers: request.headers,
    query: { disableCookieCache: true },
  });
  if (!signedIn)
    return securityError(401, 'UNAUTHORIZED', 'Sign in to continue.');
  const ip = sourceIp(request);
  if (!(await verifyChallenge(request, 'email-change', ip)))
    return challengeRequired();

  const oldEmail = signedIn.user.email;
  if (oldEmail.toLowerCase() === newEmail) return changed();

  const attempts = await reserveLimits([
    {
      key: securityKey('email-reauth', signedIn.user.id),
      windowMs: 5 * MINUTE,
      max: 5,
    },
    { key: securityKey('email-reauth-ip', ip), windowMs: HOUR, max: 30 },
  ]);
  if (attempts.retryAfter) return rateLimited(attempts.retryAfter);

  const [credential] = await dbPostgres()
    .select({ password: account.password })
    .from(account)
    .where(
      and(
        eq(account.userId, signedIn.user.id),
        eq(account.providerId, 'credential')
      )
    );
  const currentPassword = body.currentPassword;
  const context = await auth.$context;
  if (
    !credential?.password ||
    typeof currentPassword !== 'string' ||
    currentPassword.length > 128 ||
    !(await context.password.verify({
      password: currentPassword,
      hash: credential.password,
    }))
  ) {
    return securityError(
      400,
      'REAUTH_REQUIRED',
      'Enter your current account password.'
    );
  }
  const configs = await getAllConfigs();
  if (!isMailDeliveryConfigured(configs))
    return securityError(
      503,
      'MAIL_UNAVAILABLE',
      'Email delivery is unavailable.'
    );
  const quota = await reserveLimits(mailLimits(oldEmail, ip));
  if (quota.retryAfter) return rateLimited(quota.retryAfter);
  const service = await getEmailService(configs);
  const token = randomBytes(32).toString('hex');
  const change: EmailChange = {
    userId: signedIn.user.id,
    oldEmail,
    newEmail,
    stage: 'old',
    locale: body.locale === 'zh' ? 'zh' : 'en',
  };
  const id = securityKey('email-change', change.userId);
  const identifier = securityKey('email-change-token', token);
  const expiresAt = new Date(Date.now() + 30 * MINUTE);
  const value = JSON.stringify(change);
  await dbPostgres().transaction(async (tx) => {
    await tx
      .insert(verification)
      .values({ id, identifier, value, expiresAt })
      .onConflictDoUpdate({
        target: verification.id,
        set: { identifier, value, expiresAt },
      });
    await sendConfirmation(service, change, token);
  });
  return Response.json({ status: true });
}

export async function confirmAccountEmailChange(
  request: Request,
  token: string
) {
  const ip = sourceIp(request);
  const attempts = await reserveLimits([
    { key: securityKey('email-confirm-ip', ip), windowMs: MINUTE, max: 15 },
  ]);
  if (attempts.retryAfter) return rateLimited(attempts.retryAfter);
  const identifier = securityKey('email-change-token', token);
  const database = dbPostgres();
  const [pending] = await database
    .select()
    .from(verification)
    .where(
      and(
        eq(verification.identifier, identifier),
        gt(verification.expiresAt, new Date())
      )
    );
  if (!pending) return badLink();
  const change = JSON.parse(pending.value) as EmailChange;
  if (change.stage === 'old') {
    const service = await getEmailService();
    const quota = await reserveLimits(mailLimits(change.newEmail, ip));
    if (quota.retryAfter) return rateLimited(quota.retryAfter);
    const nextToken = randomBytes(32).toString('hex');
    const next: EmailChange = { ...change, stage: 'new' };
    return database.transaction(async (tx) => {
      const advanced = await tx
        .update(verification)
        .set({
          identifier: securityKey('email-change-token', nextToken),
          value: JSON.stringify(next),
          expiresAt: new Date(Date.now() + 30 * MINUTE),
        })
        .where(
          and(
            eq(verification.id, pending.id),
            eq(verification.identifier, identifier),
            gt(verification.expiresAt, new Date())
          )
        )
        .returning({ id: verification.id });
      if (!advanced.length) return badLink();
      await sendConfirmation(service, next, nextToken);
      return Response.json({ status: true, stage: 'new' });
    });
  }
  return database.transaction(async (tx) => {
    const consumed = await tx
      .delete(verification)
      .where(
        and(
          eq(verification.id, pending.id),
          eq(verification.identifier, identifier),
          gt(verification.expiresAt, new Date())
        )
      )
      .returning({ id: verification.id });
    if (!consumed.length) return badLink();
    const [existing] = await tx
      .select({ id: user.id })
      .from(user)
      .where(and(eq(user.email, change.newEmail), ne(user.id, change.userId)));
    if (existing) return changed();
    const updated = await tx
      .update(user)
      .set({ email: change.newEmail, emailVerified: true })
      .where(and(eq(user.id, change.userId), eq(user.email, change.oldEmail)))
      .returning({ id: user.id });
    if (!updated.length) return badLink();
    await tx.delete(session).where(eq(session.userId, change.userId));
    await tx
      .delete(verification)
      .where(
        and(
          eq(verification.value, change.userId),
          like(verification.identifier, 'reset-password:%')
        )
      );
    console.info('[auth-security] account email changed');
    return Response.json({ status: true, stage: 'complete' });
  });
}
