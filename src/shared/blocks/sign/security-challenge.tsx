'use client';

import { useEffect, useRef, useState } from 'react';
import Script from 'next/script';

type Turnstile = {
  render: (container: HTMLElement, options: Record<string, unknown>) => string;
  remove: (widget: string) => void;
};

function turnstileApi() {
  return (window as Window & { turnstile?: Turnstile }).turnstile;
}

export function useEmailActionToken(legacyToken = '') {
  const [token, setToken] = useState<string | null>(legacyToken || null);
  useEffect(() => {
    const fragmentToken = new URLSearchParams(
      window.location.hash.slice(1)
    ).get('token');
    setToken((current) => fragmentToken ?? (legacyToken || current || ''));
    if (fragmentToken) {
      window.history.replaceState(
        window.history.state,
        '',
        window.location.pathname + window.location.search
      );
    }
  }, [legacyToken]);
  return token;
}

export function SecurityChallenge({
  action,
  zh,
  reset,
  onToken,
}: {
  action: 'recovery' | 'email-change' | 'login';
  zh: boolean;
  reset: number;
  onToken?: (token: string) => void;
}) {
  const container = useRef<HTMLDivElement>(null);
  const [loaded, setLoaded] = useState(false);
  const [token, setToken] = useState('');
  const [failed, setFailed] = useState(false);
  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

  useEffect(() => {
    const api = turnstileApi();
    if (!loaded || !api || !container.current || !siteKey) return;
    const updateToken = (value: string) => {
      setToken(value);
      onToken?.(value);
    };
    updateToken('');
    setFailed(false);
    const widget = api.render(container.current, {
      sitekey: siteKey,
      action,
      size: 'flexible',
      language: zh ? 'zh-CN' : 'en',
      'response-field': false,
      callback: updateToken,
      'expired-callback': () => updateToken(''),
      'error-callback': () => {
        updateToken('');
        setFailed(true);
      },
    });
    return () => api.remove(widget);
  }, [action, loaded, onToken, reset, siteKey, zh]);

  return (
    <div className="min-w-0">
      {siteKey && (
        <Script
          src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
          strategy="afterInteractive"
          onReady={() => setLoaded(true)}
          onError={() => setFailed(true)}
        />
      )}
      <div ref={container} />
      <input type="hidden" name="securityChallenge" value={token} />
      {(!siteKey || failed) && (
        <p role="status" className="text-sm">
          {zh
            ? '暂时无法加载人机验证，请稍后重试。'
            : 'The security check is unavailable. Please try again later.'}
        </p>
      )}
    </div>
  );
}

function challengeHeaders(data: FormData): Record<string, string> {
  const token = data.get('securityChallenge');
  return typeof token === 'string' && token
    ? { 'x-captcha-response': token }
    : {};
}

export function securityMessage(error: unknown, zh: boolean): string | null {
  if (!error || typeof error !== 'object') return null;
  const { code, retryAfter } = error as { code?: string; retryAfter?: number };
  if (code === 'SECURITY_RATE_LIMIT') {
    return typeof retryAfter === 'number' && retryAfter > 0
      ? zh
        ? `尝试次数过多，请在 ${retryAfter} 秒后重试。`
        : `Too many attempts. Try again in ${retryAfter} seconds.`
      : zh
        ? '尝试次数过多，请稍后重试。'
        : 'Too many attempts. Try again later.';
  }
  if (code === 'CHALLENGE_REQUIRED') {
    return zh
      ? '请完成人机验证后再提交。'
      : 'Complete the security check and try again.';
  }
  if (code === 'REAUTH_REQUIRED') {
    return zh ? '请核对账户当前密码。' : 'Check your current account password.';
  }
  return null;
}

export async function postAccountSecurity(
  path: string,
  body: Record<string, string>,
  data?: FormData
) {
  const response = await fetch('/api/auth/' + path, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(data && challengeHeaders(data)),
    },
    body: JSON.stringify(body),
  });
  const result = (await response.json()) as {
    code?: string;
    message?: string;
    retryAfter?: number;
    stage?: string;
  };
  return {
    data: response.ok ? result : null,
    error: response.ok ? null : result,
  };
}
