export function challengeConfigured() {
  return Boolean(
    process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY &&
      process.env.TURNSTILE_SECRET_KEY
  );
}

export async function verifyChallenge(
  request: Request,
  action: 'recovery' | 'email-change' | 'login',
  ip: string
) {
  const token = request.headers.get('x-captcha-response');
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!challengeConfigured() || !secret || !token || token.length > 2048)
    return false;

  try {
    const body = new URLSearchParams({ secret, response: token });
    if (ip !== 'unknown') body.set('remoteip', ip);
    const response = await fetch(
      'https://challenges.cloudflare.com/turnstile/v0/siteverify',
      {
        method: 'POST',
        body,
        signal: AbortSignal.timeout(6000),
        cache: 'no-store',
      }
    );
    if (!response.ok) return false;
    const result = (await response.json()) as {
      success?: boolean;
      action?: string;
      hostname?: string;
    };
    return (
      result.success === true &&
      result.action === action &&
      result.hostname === new URL(request.url).hostname
    );
  } catch {
    console.warn('[auth-security] challenge verification unavailable');
    return false;
  }
}
