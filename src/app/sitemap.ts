import type { MetadataRoute } from 'next';

import { envConfigs } from '@/config';
import { defaultLocale, locales } from '@/config/locale';

export default function sitemap(): MetadataRoute.Sitemap {
  const origin = envConfigs.app_url.replace(/\/$/, '');
  return ['', '/privacy-policy', '/terms-of-service'].flatMap((path) => {
    const languages = Object.fromEntries(
      locales.map((locale) => [
        locale,
        `${origin}${locale === defaultLocale ? '' : `/${locale}`}${path}`,
      ])
    );

    return locales.map((locale) => ({
      url: languages[locale],
      alternates: { languages },
    }));
  });
}
