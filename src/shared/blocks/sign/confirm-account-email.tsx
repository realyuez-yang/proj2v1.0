'use client';

import { useState } from 'react';

import { Link } from '@/core/i18n/navigation';
import { Button } from '@/shared/components/ui/button';

import {
  postAccountSecurity,
  securityMessage,
  useEmailActionToken,
} from './security-challenge';

export function ConfirmAccountEmail({
  zh,
  firstStep,
}: {
  zh: boolean;
  firstStep: boolean;
}) {
  const t = (cn: string, en: string) => (zh ? cn : en);
  const token = useEmailActionToken();
  const validToken = token !== null && /^[a-f0-9]{64}$/.test(token);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [complete, setComplete] = useState(false);
  async function confirm() {
    if (!validToken || !token) return;
    setBusy(true);
    setMessage('');
    try {
      const result = await postAccountSecurity('confirm-account-email', {
        token,
      });
      if (result.error) {
        setMessage(
          securityMessage(result.error, zh) ??
            (result.error.code === 'INVALID_TOKEN'
              ? t(
                  '链接已过期或已使用。请在个人中心重新申请。',
                  'This link has expired or was used. Request another in your account.'
                )
              : t(
                  '暂时无法更换邮箱，请稍后重试。',
                  'Unable to change your email. Try again later.'
                ))
        );
        return;
      }
      setComplete(true);
      setMessage(
        result.data?.stage === 'new'
          ? t(
              '已批准，请打开新邮箱中的验证邮件。',
              'Approved. Check the verification email sent to your new address.'
            )
          : t(
              '邮箱已更换，请用新地址重新登录。',
              'Email changed. Sign in again with your new address.'
            )
      );
    } catch {
      setMessage(t('连接失败，请重试。', 'Connection failed. Try again.'));
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="bg-card mx-auto grid max-w-sm gap-5 rounded-xl border p-6">
      <h1 className="text-2xl font-semibold">
        {firstStep
          ? t('批准更换邮箱', 'Approve email change')
          : t('验证新邮箱', 'Verify your new email')}
      </h1>
      {token !== null && !validToken && (
        <p>
          {t(
            '链接无效，请重新申请。',
            'This link is invalid. Request another.'
          )}
        </p>
      )}
      {validToken && !complete && (
        <Button disabled={busy} onClick={confirm}>
          {t('确认', 'Confirm')}
        </Button>
      )}
      {message && <p role="status">{message}</p>}
      <Link className="text-sm underline" href="/sign-in">
        {t('返回登录', 'Back to sign in')}
      </Link>
    </section>
  );
}
