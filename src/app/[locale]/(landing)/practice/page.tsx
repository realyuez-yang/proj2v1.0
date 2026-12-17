import { Suspense } from 'react';
import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';

import { redirect } from '@/core/i18n/navigation';
import { PracticeExperience } from '@/shared/blocks/ielts/practice-experience';
import { getSignUser } from '@/shared/models/user';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const zh = locale === 'zh';

  return {
    title: zh ? 'Part 2 训练工作台' : 'Part 2 Practice Studio',
    description: zh
      ? '使用真实故事完成雅思口语 Part 2 选题、故事卡、录音和示例反馈与复练。'
      : 'Prepare your IELTS Speaking Part 2 story, record an answer and explore sample feedback.',
    robots: {
      index: false,
      follow: false,
    },
  };
}

function PracticeFallback({ locale }: { locale: string }) {
  return (
    <div className="ielts-practice">
      <div className="practice-shell hydration-shell" role="status">
        <div>
          <div className="skeleton-card" />
          <p
            className="small-copy"
            style={{ marginTop: 16, textAlign: 'center' }}
          >
            {locale === 'zh' ? '正在恢复演示进度…' : 'Restoring demo progress…'}
          </p>
        </div>
      </div>
    </div>
  );
}

export default async function PracticePage({
  params,
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const user = await getSignUser();
  if (!user) {
    const query = new URLSearchParams();
    for (const [key, value] of Object.entries(await searchParams)) {
      for (const entry of Array.isArray(value) ? value : value ? [value] : [])
        query.append(key, entry);
    }
    const target = '/practice' + (query.size ? '?' + query : '');
    return redirect({
      locale,
      href: '/sign-in?callbackUrl=' + encodeURIComponent(target),
    });
  }
  setRequestLocale(locale);

  return (
    <Suspense fallback={<PracticeFallback locale={locale} />}>
      <PracticeExperience key={user.id} locale={locale} userId={user.id} />
    </Suspense>
  );
}
