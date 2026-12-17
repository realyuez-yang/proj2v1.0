import { redirect } from '@/core/i18n/navigation';
import { getSignUser } from '@/shared/models/user';

export default async function PracticeGuide({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!(await getSignUser()))
    redirect({ locale, href: '/sign-in?callbackUrl=%2Fhow-to-practice' });
  redirect({ locale, href: '/#how-it-works' });
}
