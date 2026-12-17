import { ConfirmAccountEmail } from '@/shared/blocks/sign/confirm-account-email';

export const metadata = {
  robots: { index: false, follow: false },
  referrer: 'no-referrer' as const,
};

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ stage?: string }>;
}) {
  const [{ locale }, query] = await Promise.all([params, searchParams]);
  return (
    <ConfirmAccountEmail
      zh={locale === 'zh'}
      firstStep={query.stage === 'old'}
    />
  );
}
