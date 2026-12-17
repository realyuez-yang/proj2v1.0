import { requirePermission } from '@/core/rbac/permission';
import { readHome } from '@/shared/models/homepage';

import { HomeEditor } from './editor';

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ language?: string }>;
}) {
  const { locale } = await params;
  await requirePermission({
    code: 'admin.homepage.write',
    locale,
    redirectUrl: '/no-permission',
  });
  const lang = (await searchParams).language;
  const language =
    lang === 'en' || lang === 'zh' ? lang : locale === 'zh' ? 'zh' : 'en';
  const { state } = await readHome(language);
  return <HomeEditor key={language} language={language} initial={state} />;
}
