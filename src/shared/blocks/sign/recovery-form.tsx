'use client';

import { useState, type FormEvent } from 'react';

import { Link } from '@/core/i18n/navigation';
import { Button } from '@/shared/components/ui/button';
import { Input } from '@/shared/components/ui/input';

import {
  postAccountSecurity,
  SecurityChallenge,
  securityMessage,
  useEmailActionToken,
} from './security-challenge';

export function RecoveryForm({
  zh,
  token: legacyToken,
  invalid,
  enabled,
}: {
  zh: boolean;
  token: string;
  invalid: boolean;
  enabled: boolean;
}) {
  const t = (cn: string, en: string) => (zh ? cn : en);
  const token = useEmailActionToken(legacyToken);
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState(false);
  const [expired, setExpired] = useState(invalid);
  const [error, setError] = useState('');
  const [challengeReset, setChallengeReset] = useState(0);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    setError('');
    if (token && data.get('password') !== data.get('confirm')) {
      setError(t('两次输入的密码不同。', 'The passwords do not match.'));
      return;
    }
    setPending(true);
    try {
      const response = token
        ? await postAccountSecurity('reset-password', {
            token,
            newPassword: String(data.get('password')),
          })
        : await postAccountSecurity(
            'request-password-reset',
            {
              email: String(data.get('email')).trim(),
              locale: zh ? 'zh' : 'en',
            },
            data
          );
      if (response.error) {
        if (token && response.error.code === 'INVALID_TOKEN') setExpired(true);
        else
          setError(
            securityMessage(response.error, zh) ??
              t(
                '暂时无法处理请求，请稍后重试。',
                'Unable to process your request. Please try again later.'
              )
          );
      } else {
        form.reset();
        setDone(true);
      }
    } catch {
      setError(t('连接失败，请重试。', 'Connection failed. Please try again.'));
    } finally {
      if (!token) setChallengeReset((count) => count + 1);
      setPending(false);
    }
  }
  return (
    <section className="bg-card mx-auto grid max-w-sm gap-5 rounded-xl border p-6">
      <h1 className="text-2xl font-semibold">
        {token
          ? t('设置新密码', 'Set a new password')
          : t('找回密码', 'Recover your password')}
      </h1>
      {token === null ? null : expired ? (
        <>
          <p>
            {t(
              '链接已过期或已使用，请重新申请。',
              'This link has expired or was already used. Request another link.'
            )}
          </p>
          <a
            className="underline"
            href={zh ? '/zh/recover-password' : '/recover-password'}
          >
            {t('重新申请链接', 'Request another link')}
          </a>
        </>
      ) : done ? (
        <p role="status">
          {token
            ? t(
                '密码已更新，请用新密码重新登录。',
                'Your password has been updated. Sign in with your new password.'
              )
            : t(
                '如果此邮箱已注册，请查收重设邮件，也可以查看垃圾邮件文件夹。链接在 30 分钟内有效。',
                'If this email is registered, check your inbox and spam folder. The link is valid for 30 minutes.'
              )}
        </p>
      ) : !enabled && !token ? (
        <p>
          {t(
            '本站尚未启用找回密码邮件。如果你是用 Google 注册的，请返回登录页选择 Google 登录。',
            'Recovery email is not configured yet. If you registered with Google, return to sign-in and choose Google.'
          )}
        </p>
      ) : (
        <form className="grid gap-4" onSubmit={submit}>
          {token ? (
            <>
              <label>
                {t(
                  '新密码（至少 8 位）',
                  'New password (at least 8 characters)'
                )}
                <Input
                  name="password"
                  type="password"
                  minLength={8}
                  maxLength={128}
                  required
                  autoComplete="new-password"
                />
              </label>
              <label>
                {t('再次输入新密码', 'Confirm new password')}
                <Input
                  name="confirm"
                  type="password"
                  required
                  autoComplete="new-password"
                />
              </label>
            </>
          ) : (
            <label>
              {t('注册邮箱', 'Account email')}
              <Input name="email" type="email" autoComplete="email" required />
            </label>
          )}
          {!token && (
            <SecurityChallenge
              action="recovery"
              zh={zh}
              reset={challengeReset}
            />
          )}
          {error && <p role="alert">{error}</p>}
          <Button disabled={pending}>
            {token
              ? t('保存新密码', 'Save new password')
              : t('发送重设链接', 'Send reset link')}
          </Button>
        </form>
      )}
      <Link href="/sign-in" className="text-sm underline">
        {t('返回登录', 'Back to sign in')}
      </Link>
    </section>
  );
}
