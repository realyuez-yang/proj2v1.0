import { Suspense } from 'react';
import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';

import { PracticeExperience } from '@/shared/blocks/ielts/practice-experience';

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
      ? '使用真实故事完成雅思口语 Part 2 选题、故事卡、录音和评分复练演示。'
      : 'Explore a clickable IELTS Speaking Part 2 story, recording, feedback, and retry prototype.',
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
          <p className="small-copy" style={{ marginTop: 16, textAlign: 'center' }}>
            {locale === 'zh' ? '正在恢复演示进度…' : 'Restoring demo progress…'}
          </p>
        </div>
      </div>
    </div>
  );
}

export default async function PracticePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <Suspense fallback={<PracticeFallback locale={locale} />}>
      <PracticeExperience locale={locale} />
    </Suspense>
  );
}
