import assert from 'node:assert/strict';
import test from 'node:test';

import { verifyChallenge } from './challenge';
import { protectAuthPost } from './protect-post';
import { checkWindow, HOUR, MINUTE } from './security-limits';

test('password changes and resets share a sliding five-minute window', () => {
  const rule = { windowMs: 5 * MINUTE, max: 3 };
  const attempts = [10_000, 20_000, 299_000];
  assert.equal(checkWindow(attempts.slice(0, 2), 300_001, rule).retryAfter, 0);
  assert.equal(checkWindow(attempts, 300_001, rule).retryAfter, 10);
  assert.equal(checkWindow(attempts, 310_000, rule).retryAfter, 0);
});

test('mail limits enforce both the minute cooldown and the hourly cap', () => {
  const rule = { windowMs: HOUR, max: 5, minIntervalMs: () => MINUTE };
  assert.equal(checkWindow([0], MINUTE - 1, rule).retryAfter, 1);
  assert.equal(checkWindow([0], MINUTE, rule).retryAfter, 0);
  assert.equal(
    checkWindow(
      [0, MINUTE, 2 * MINUTE, 3 * MINUTE, 4 * MINUTE],
      5 * MINUTE,
      rule
    ).retryAfter,
    3300
  );
});

test('repeated login attempts trigger a challenge and a cooldown', () => {
  const rule = {
    windowMs: 10 * MINUTE,
    max: 10,
    challengeAfter: 3,
    minIntervalMs: (count: number) => (count >= 3 ? 2000 : 0),
  };
  const attempts = [1000, 2000, 3000];
  assert.equal(checkWindow(attempts, 4000, rule).retryAfter, 1);
  assert.equal(checkWindow(attempts, 5000, rule).needsChallenge, true);
  assert.equal(checkWindow(attempts, 5000, rule, true).needsChallenge, false);
});

test('reset-email requests require human verification on both auth endpoints', async () => {
  const origin = 'http://localhost:3000';
  for (const route of ['request-password-reset', 'forget-password']) {
    const request = new Request(origin + '/api/auth/' + route, {
      method: 'POST',
      headers: { Origin: origin, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'someone@example.test' }),
    });
    const response = await protectAuthPost(
      request,
      async () => {
        throw new Error('The auth instance is not needed before verification');
      },
      async () => {
        throw new Error('The auth handler must not run before verification');
      }
    );
    assert.equal(response.status, 400);
    assert.equal((await response.json()).code, 'CHALLENGE_REQUIRED');
  }
});

test('human verification checks action and hostname and rejects a consumed token', async (context) => {
  const site = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
  const secret = process.env.TURNSTILE_SECRET_KEY;
  process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY = 'test-site';
  process.env.TURNSTILE_SECRET_KEY = 'test-secret';
  context.after(() => {
    if (site === undefined) delete process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
    else process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY = site;
    if (secret === undefined) delete process.env.TURNSTILE_SECRET_KEY;
    else process.env.TURNSTILE_SECRET_KEY = secret;
  });
  const request = new Request(
    'https://aieltutor.com/api/auth/request-password-reset',
    {
      headers: { 'x-captcha-response': 'test-response' },
    }
  );
  const outcome = {
    success: true,
    action: 'recovery',
    hostname: 'aieltutor.com',
  };
  context.mock.method(globalThis, 'fetch', async () => Response.json(outcome));
  assert.equal(
    await verifyChallenge(request, 'email-change', 'unknown'),
    false
  );
  outcome.hostname = 'elsewhere.example';
  assert.equal(await verifyChallenge(request, 'recovery', 'unknown'), false);
  outcome.hostname = 'aieltutor.com';
  assert.equal(await verifyChallenge(request, 'recovery', 'unknown'), true);
  outcome.success = false;
  assert.equal(await verifyChallenge(request, 'recovery', 'unknown'), false);
});
