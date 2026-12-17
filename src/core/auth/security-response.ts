export function securityError(
  status: number,
  code: string,
  message: string,
  retryAfter?: number
) {
  return Response.json(
    { code, message, retryAfter },
    {
      status,
      headers: {
        'Cache-Control': 'no-store',
        ...(retryAfter ? { 'Retry-After': String(retryAfter) } : {}),
      },
    }
  );
}

export function rateLimited(seconds: number) {
  return securityError(
    429,
    'SECURITY_RATE_LIMIT',
    'Too many requests. Try again later.',
    seconds
  );
}

export function challengeRequired() {
  return securityError(
    400,
    'CHALLENGE_REQUIRED',
    'Complete the security check and try again.'
  );
}
