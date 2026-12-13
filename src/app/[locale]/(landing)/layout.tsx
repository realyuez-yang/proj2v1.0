import { ReactNode } from 'react';
import { getLocale } from 'next-intl/server';

import { IeltsSiteShell } from '@/shared/blocks/ielts/site-shell';

export default async function LandingLayout({
  children,
}: {
  children: ReactNode;
}) {
  const locale = await getLocale();
  return <IeltsSiteShell locale={locale}>{children}</IeltsSiteShell>;
}
