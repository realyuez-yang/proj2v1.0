'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';

import { authClient } from '@/core/auth/client';
import { Link } from '@/core/i18n/navigation';
import {
  postAccountSecurity,
  SecurityChallenge,
  securityMessage,
} from '@/shared/blocks/sign/security-challenge';

type Props = {
  zh: boolean;
  name: string;
  email: string;
  image: string;
  joined: string;
  verified: boolean;
  providers: string[];
  mailEnabled: boolean;
};

async function readAvatar(file: File) {
  if (
    !['image/jpeg', 'image/png', 'image/webp'].includes(file.type) ||
    file.size > 5 * 1024 * 1024
  )
    throw new Error();
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 96;
    const side = Math.min(img.width, img.height);
    canvas
      .getContext('2d')!
      .drawImage(
        img,
        (img.width - side) / 2,
        (img.height - side) / 2,
        side,
        side,
        0,
        0,
        96,
        96
      );
    return canvas.toDataURL('image/jpeg', 0.75);
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function AccountPanel(p: Props) {
  const t = (cn: string, en: string) => (p.zh ? cn : en);
  const router = useRouter();
  const [name, setName] = useState(p.name);
  const [avatar, setAvatar] = useState(p.image);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [challengeReset, setChallengeReset] = useState(0);
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setBusy(true);
    setNotice('');
    try {
      let message = t('已保存', 'Saved');
      let result;
      if (form.id === 'profile') {
        if (!name.trim()) throw new Error(t('请输入昵称', 'Enter a name'));
        result = await authClient.updateUser({
          name: name.trim(),
          image: avatar || null,
        });
      } else if (form.id === 'email') {
        result = await postAccountSecurity(
          'change-email',
          {
            newEmail: String(data.get('email')),
            currentPassword: String(data.get('currentPassword')),
            locale: p.zh ? 'zh' : 'en',
          },
          data
        );
        message = t(
          '请先在当前邮箱批准更换，再打开新邮箱里的验证链接。',
          'Approve the change in your current inbox, then verify the new address.'
        );
      } else {
        result = await postAccountSecurity('change-password', {
          currentPassword: String(data.get('current')),
          newPassword: String(data.get('next')),
        });
      }
      if (result.error)
        throw new Error(
          securityMessage(result.error, p.zh) ?? result.error.message
        );
      if (form.id !== 'profile') form.reset();
      setNotice(message);
      router.refresh();
    } catch (error) {
      setNotice(
        (error instanceof Error && error.message) ||
          t('保存失败，请重试', 'Could not save. Try again.')
      );
    } finally {
      if (form.id === 'email') setChallengeReset((count) => count + 1);
      setBusy(false);
    }
  }
  const button = (label: string) => (
    <button className="ielts-button" type="submit" disabled={busy}>
      {label}
    </button>
  );
  return (
    <section className="mx-auto max-w-2xl space-y-6 px-5 py-12">
      <h1 className="text-3xl font-bold">{t('个人中心', 'My account')}</h1>
      <p>
        {p.email} ·{' '}
        {p.verified
          ? t('邮箱已验证', 'Verified email')
          : t('邮箱待验证', 'Unverified email')}
        <br />
        {t('注册日期', 'Joined')} {p.joined} ·{' '}
        {p.providers
          .map((v) => (v === 'credential' ? t('邮箱密码', 'Password') : v))
          .join(' / ')}
      </p>
      <div role="status" aria-live="polite" className="font-medium">
        {notice}
      </div>
      <form
        id="profile"
        onSubmit={save}
        className="grid gap-4 rounded-2xl border bg-white p-6"
      >
        <h2 className="text-xl font-semibold">{t('个人资料', 'Profile')}</h2>
        {avatar && (
          <img
            alt={t('当前头像', 'Current avatar')}
            src={avatar}
            width="64"
            height="64"
            className="rounded-full object-cover"
          />
        )}
        <label>
          {t('更换头像', 'Change avatar')}{' '}
          <small>JPG / PNG / WebP · 5 MB</small>
          <input
            className="block"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            disabled={busy}
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              setBusy(true);
              try {
                setAvatar(await readAvatar(file));
                setNotice('');
              } catch {
                setNotice(
                  t(
                    '请选择 5 MB 以内的有效图片',
                    'Choose a valid image up to 5 MB'
                  )
                );
              } finally {
                setBusy(false);
              }
            }}
          />
        </label>
        <label>
          {t('昵称', 'Display name')}
          <input
            className="block w-full rounded border p-2"
            required
            maxLength={80}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </label>
        {button(t('保存资料', 'Save profile'))}
      </form>
      <form
        id="email"
        onSubmit={save}
        className="grid gap-4 rounded-2xl border bg-white p-6"
      >
        <h2 className="text-xl font-semibold">
          {t('更改账户邮箱', 'Change account email')}
        </h2>
        {p.mailEnabled && p.providers.includes('credential') ? (
          <>
            <label>
              {t('新邮箱', 'New email')}
              <input
                className="block w-full rounded border p-2"
                type="email"
                name="email"
                required
              />
            </label>
            <label>
              {t('当前密码', 'Current password')}
              <input
                className="block w-full rounded border p-2"
                type="password"
                name="currentPassword"
                maxLength={128}
                autoComplete="current-password"
                required
              />
            </label>
            <SecurityChallenge
              action="email-change"
              zh={p.zh}
              reset={challengeReset}
            />
            {button(t('更改邮箱', 'Change email'))}
          </>
        ) : (
          <p>
            {p.mailEnabled
              ? t(
                  '请先通过邮件重设密码，为账户设置密码后再更换邮箱。',
                  'Set an account password through email recovery before changing your email.'
                )
              : t(
                  '邮件服务尚未启用，暂时无法更换邮箱。',
                  'Email changes will be available once email delivery is configured.'
                )}
          </p>
        )}
      </form>
      <form
        id="password"
        onSubmit={save}
        className="grid gap-4 rounded-2xl border bg-white p-6"
      >
        <h2 className="text-xl font-semibold">
          {t('密码管理', 'Password settings')}
        </h2>
        {p.providers.includes('credential') ? (
          <>
            <Link href="/recover-password" className="text-sm underline">
              {t(
                '忘记当前密码？通过邮件重设',
                'Forgot your password? Reset by email'
              )}
            </Link>
            <label>
              {t('当前密码', 'Current password')}
              <input
                className="block w-full rounded border p-2"
                required
                type="password"
                name="current"
                autoComplete="current-password"
              />
            </label>
            <label>
              {t('新密码（至少 8 位）', 'New password (8 characters minimum)')}
              <input
                className="block w-full rounded border p-2"
                required
                type="password"
                minLength={8}
                maxLength={128}
                name="next"
                autoComplete="new-password"
              />
            </label>
            {button(t('更新密码', 'Update password'))}
          </>
        ) : (
          <p>
            {t(
              '你通过第三方账户登录，请在对应账户的安全设置中管理密码。',
              'Manage your password in the security settings of your sign-in provider.'
            )}
          </p>
        )}
      </form>
    </section>
  );
}
