import type { MetadataRoute } from 'next';

import { envConfigs } from '@/config';
import { defaultLocale, locales } from '@/config/locale';

export default function sitemap(): MetadataRoute.Sitemap {
  const origin = envConfigs.app_url.replace(/\/$/, '');
  const languages = Object.fromEntries(
    locales.map((locale) => [
      locale,
      `${origin}${locale === defaultLocale ? '' : `/${locale}`}`,
    ])
  );

  return locales.map((locale) => ({
    url: languages[locale],
    alternates: { languages },
    changeFrequency: 'monthly',
    priority: 1,
  }));
}
