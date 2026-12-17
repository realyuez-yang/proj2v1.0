import { createHmac } from 'node:crypto';
import { isIP } from 'node:net';
import { eq, sql } from 'drizzle-orm';

import { dbPostgres } from '@/core/db';
import { envConfigs } from '@/config';
import { verification } from '@/config/db/schema.postgres';

export const MINUTE = 60_000;
export const HOUR = 60 * MINUTE;

export function securityKey(scope: string, value: string) {
  if (!envConfigs.auth_secret) throw new Error('Auth secret is required');
  return (
    'auth-security:' +
    createHmac('sha256', envConfigs.auth_secret)
      .update(JSON.stringify([scope, value]))
      .digest('hex')
  );
}

export function sourceIp(request: Request) {
  const address = process.env.VERCEL
    ? request.headers.get('x-vercel-forwarded-for')?.split(',')[0]?.trim()
    : null;
  return address && isIP(address) ? address : 'unknown';
}

type Limit = {
  key: string;
  windowMs: number;
  max: number;
  minIntervalMs?: (count: number) => number;
  challengeAfter?: number;
};

export function checkWindow(
  history: number[],
  now: number,
  limit: Omit<Limit, 'key'>,
  verified = false
) {
  const recent = history.filter((time) => time > now - limit.windowMs);
  const oldestBlocked = recent[recent.length - limit.max];
  const last = recent.at(-1);
  const retryMs = Math.max(
    oldestBlocked === undefined ? 0 : oldestBlocked + limit.windowMs - now,
    last === undefined
      ? 0
      : last + (limit.minIntervalMs?.(recent.length) ?? 0) - now
  );
  return {
    recent,
    retryAfter: Math.ceil(retryMs / 1000),
    needsChallenge:
      !verified &&
      limit.challengeAfter !== undefined &&
      recent.length >= limit.challengeAfter,
  };
}

export async function reserveLimits(limits: Limit[], verified = false) {
  const result = await dbPostgres().transaction(async (tx) => {
    // Stable lock order prevents deadlocks when a request touches several quotas.
    const ordered = [...limits].sort((a, b) => a.key.localeCompare(b.key));
    for (const { key } of ordered) {
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${key}, 0))`
      );
    }
    const now = Date.now();
    const updates = [];
    for (const limit of ordered) {
      const [row] = await tx
        .select({ value: verification.value })
        .from(verification)
        .where(eq(verification.id, limit.key));
      updates.push({
        limit,
        ...checkWindow(row ? JSON.parse(row.value) : [], now, limit, verified),
      });
    }
    const retryAfter = Math.max(0, ...updates.map((entry) => entry.retryAfter));
    const needsChallenge = updates.some((entry) => entry.needsChallenge);
    if (!retryAfter && !needsChallenge) {
      for (const { limit, recent } of updates) {
        const value = JSON.stringify([...recent, now]);
        const expiresAt = new Date(now + limit.windowMs);
        await tx
          .insert(verification)
          .values({
            id: limit.key,
            identifier: limit.key,
            value,
            expiresAt,
          })
          .onConflictDoUpdate({
            target: verification.id,
            set: { value, expiresAt },
          });
      }
    }
    return { retryAfter, needsChallenge, at: now };
  });
  if (result.retryAfter) console.info('[auth-security] rate limit applied');
  return result;
}

export async function clearLoginAttempts(key: string, through: number) {
  await dbPostgres().transaction(async (tx) => {
    await tx.execute(
      sql`select pg_advisory_xact_lock(hashtextextended(${key}, 0))`
    );
    const [row] = await tx
      .select({ value: verification.value })
      .from(verification)
      .where(eq(verification.id, key));
    if (!row) return;
    const newer = (JSON.parse(row.value) as number[]).filter(
      (time) => time > through
    );
    await tx
      .update(verification)
      .set({ value: JSON.stringify(newer) })
      .where(eq(verification.id, key));
  });
}

export function mailLimits(email: string, ip?: string): Limit[] {
  const normalized = email.trim().toLowerCase();
  return [
    {
      key: securityKey('mail-recipient', normalized),
      windowMs: HOUR,
      max: 5,
      minIntervalMs: () => MINUTE,
    },
    ...(ip
      ? [{ key: securityKey('mail-ip', ip), windowMs: HOUR, max: 15 }]
      : []),
  ];
}
