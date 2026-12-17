import { headers } from 'next/headers';
import { redirect } from 'next/navigation';

import { getAuth } from '@/core/auth';
import { AccountPanel } from '@/shared/blocks/ielts/account-panel';
import { getAllConfigs } from '@/shared/models/config';
import { isMailDeliveryConfigured } from '@/shared/services/email';

export default async function AccountPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const prefix = locale === 'zh' ? '/zh' : '';
  const auth = await getAuth();
  const requestHeaders = await headers();
  const session = await auth.api.getSession({ headers: requestHeaders });
  if (!session)
    redirect(
      prefix + '/sign-in?callbackUrl=' + encodeURIComponent(prefix + '/account')
    );
  const accounts = await auth.api.listUserAccounts({ headers: requestHeaders });
  const configs = await getAllConfigs();
  const { name, email, image, createdAt, emailVerified } = session.user;
  return (
    <AccountPanel
      zh={locale === 'zh'}
      name={name}
      email={email}
      image={image || ''}
      joined={new Date(createdAt).toISOString().slice(0, 10)}
      verified={emailVerified}
      providers={accounts.map((a) => a.providerId)}
      mailEnabled={isMailDeliveryConfigured(configs)}
    />
  );
}
