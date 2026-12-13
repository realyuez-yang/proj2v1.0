import { setRequestLocale } from 'next-intl/server';

import { IeltsLandingPage } from '@/shared/blocks/ielts/landing-page';

export const revalidate = 3600;

export default async function LandingPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return <IeltsLandingPage locale={locale} />;
}
