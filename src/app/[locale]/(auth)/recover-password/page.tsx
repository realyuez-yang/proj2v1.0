import { RecoveryForm } from '@/shared/blocks/sign/recovery-form';
import { getAllConfigs } from '@/shared/models/config';
import { isMailDeliveryConfigured } from '@/shared/services/email';

export const metadata = {
  robots: { index: false, follow: false },
  referrer: 'no-referrer' as const,
};
export default async function RecoverPassword({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ token?: string; error?: string }>;
}) {
  const [{ locale }, query, configs] = await Promise.all([
    params,
    searchParams,
    getAllConfigs(),
  ]);
  return (
    <RecoveryForm
      zh={locale === 'zh'}
      token={typeof query.token === 'string' ? query.token : ''}
      invalid={Boolean(query.error)}
      enabled={isMailDeliveryConfigured(configs)}
    />
  );
}
