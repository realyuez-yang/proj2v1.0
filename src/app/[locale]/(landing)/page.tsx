import { setRequestLocale } from 'next-intl/server';

import { LandingMotion } from '@/shared/blocks/ielts/landing-motion';
import { IeltsLandingPage } from '@/shared/blocks/ielts/landing-page';
import { getMetadata } from '@/shared/lib/seo';
import { liveHome } from '@/shared/models/homepage';

export const dynamic = 'force-dynamic';
export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const { fields } = await liveHome(locale);
  return getMetadata({
    title: fields['seo.title'],
    description: fields['seo.description'],
    canonicalUrl: '/',
  })({ params });
}

export default async function LandingPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <LandingMotion>
      <IeltsLandingPage locale={locale} content={await liveHome(locale)} />
    </LandingMotion>
  );
}
