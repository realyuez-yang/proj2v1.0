'use client';

import { useState } from 'react';
import { AudioLines, Globe2, Menu, X } from 'lucide-react';

import { Link, usePathname, useRouter } from '@/core/i18n/navigation';

import './ielts.css';

export function IeltsSiteShell({
  children,
  hiddenSections,
  locale,
}: {
  children: React.ReactNode;
  locale: string;
  hiddenSections: string[];
}) {
  const zh = locale === 'zh';
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const practice = pathname.startsWith('/practice');
  const copy = zh
    ? {
        name: '雅思口语AI陪练',
        process: '如何练习',
        report: '报告示例',
        faq: '常见问题',
        workspace: '训练工作台',
        start: '开始准备我的故事',
        skip: '跳至主要内容',
        menu: '打开导航菜单',
        close: '关闭导航菜单',
        tagline: '你的真实故事，值得被听见。',
        note: '练习进度保存在当前浏览器，录音不上传。',
        disclaimer:
          '独立备考练习工具，非雅思官方服务。当前报告为示例数据，不代表真实评分或官方成绩。',
      }
    : {
        name: 'IELTS StoryLab',
        process: 'How it works',
        report: 'Sample report',
        faq: 'FAQ',
        workspace: 'Practice studio',
        start: 'Build my first story',
        skip: 'Skip to content',
        menu: 'Open navigation',
        close: 'Close navigation',
        tagline: 'Your real stories deserve to be heard.',
        note: 'Progress stays in this browser. Recordings are not uploaded.',
        disclaimer:
          'An independent practice tool, not an official IELTS service. Reports use sample data and are not real assessments or official results.',
      };
  const links = [
    { section: 'usage', href: '/how-to-practice', label: copy.process },
    { section: 'report', href: '/#report-preview', label: copy.report },
    { section: 'faq', href: '/#faq', label: copy.faq },
    { href: '/account', label: zh ? '个人中心' : 'My account' },
  ].filter((link) => !link.section || !hiddenSections.includes(link.section));

  return (
    <div className={`ielts-site${practice ? 'ielts-site-workspace' : ''}`}>
      <a className="ielts-skip-link" href="#ielts-main">
        {copy.skip}
      </a>
      <header className="ielts-site-header">
        <div className="ielts-container ielts-header-inner">
          <Link href="/" className="ielts-brand" aria-label={copy.name}>
            <span className="ielts-brand-icon" aria-hidden="true">
              <AudioLines size={25} strokeWidth={2.3} />
            </span>
            <span className="ielts-brand-name">{copy.name}</span>
          </Link>
          <nav
            className="ielts-desktop-nav"
            aria-label={zh ? '主导航' : 'Main navigation'}
          >
            {links.map((link) => (
              <Link key={link.href} href={link.href}>
                {link.label}
              </Link>
            ))}
          </nav>
          <div className="ielts-header-actions">
            <Link
              href={pathname}
              locale={zh ? 'en' : 'zh'}
              className="ielts-language"
              aria-label={zh ? 'Switch to English' : '切换至中文'}
              onClick={(event) => {
                event.preventDefault();
                setMenuOpen(false);
                router.replace(
                  `${pathname}${window.location.search}${window.location.hash}`,
                  { locale: zh ? 'en' : 'zh', scroll: false }
                );
              }}
            >
              <Globe2 size={17} aria-hidden="true" />
              <span>{zh ? 'EN' : '中文'}</span>
            </Link>
            <Link
              href="/practice?step=goal"
              className="ielts-button ielts-header-cta"
            >
              {practice ? copy.workspace : copy.start}
            </Link>
            <button
              type="button"
              className="ielts-mobile-toggle"
              aria-expanded={menuOpen}
              aria-controls="ielts-mobile-navigation"
              aria-label={menuOpen ? copy.close : copy.menu}
              onClick={() => setMenuOpen(!menuOpen)}
            >
              {menuOpen ? <X size={23} /> : <Menu size={23} />}
            </button>
          </div>
        </div>
        {menuOpen && (
          <nav
            id="ielts-mobile-navigation"
            className="ielts-mobile-nav"
            aria-label={zh ? '移动导航' : 'Mobile navigation'}
          >
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMenuOpen(false)}
              >
                {link.label}
              </Link>
            ))}
            <Link href="/practice?step=goal" onClick={() => setMenuOpen(false)}>
              {copy.start}
            </Link>
          </nav>
        )}
      </header>
      <main id="ielts-main">{children}</main>
      <footer className="ielts-site-footer">
        <div className="ielts-container">
          <div className="ielts-footer-top">
            <div>
              <Link href="/" className="ielts-brand">
                <span className="ielts-brand-icon" aria-hidden="true">
                  <AudioLines size={23} />
                </span>
                <span className="ielts-brand-name">{copy.name}</span>
              </Link>
              <p className="ielts-footer-tagline">{copy.tagline}</p>
            </div>
            <div className="ielts-footer-links">
              <Link href="/practice?step=goal">{copy.workspace}</Link>
              <Link href="/practice?step=report&example=1">{copy.report}</Link>
              <Link href="/privacy-policy">
                {zh ? '隐私政策' : 'Privacy policy'}
              </Link>
              <Link href="/terms-of-service">
                {zh ? '服务条款' : 'Terms of service'}
              </Link>
              {!hiddenSections.includes('faq') && (
                <Link href="/#faq">{copy.faq}</Link>
              )}
            </div>
          </div>
          <div className="ielts-footer-bottom">
            <div>
              <p>{copy.note}</p>
              <p>{copy.disclaimer}</p>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
