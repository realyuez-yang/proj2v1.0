'use client';

import { useEffect, useRef, type ReactNode } from 'react';

export function LandingMotion({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const sections = root.current?.querySelectorAll<HTMLElement>(
      '.ielts-landing > section'
    );
    if (!sections || !('IntersectionObserver' in window)) return;
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const animations = new Map<Element, Animation>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting || preference.matches) continue;
          const body = entry.target.querySelector('.ielts-page-width');
          if (!body || !body.animate) continue;
          animations.get(body)?.cancel();
          const animation = body.animate(
            [
              { opacity: 0.55, transform: 'translateY(18px)' },
              { opacity: 1, transform: 'translateY(0)' },
            ],
            { duration: 420, easing: 'ease-out' }
          );
          animations.set(body, animation);
        }
      },
      { rootMargin: '0px 0px -8% 0px' }
    );
    sections.forEach((section, index) => {
      if (index) observer.observe(section);
    });
    const listeners = new AbortController();
    const desktop = window.matchMedia(
      '(min-width: 901px) and (min-height: 650px)'
    );
    let timer: number | undefined;
    const cancelSnap = () => window.clearTimeout(timer);
    const snapAfterWheel = (event: WheelEvent) => {
      if (
        !desktop.matches ||
        preference.matches ||
        event.ctrlKey ||
        Math.abs(event.deltaY) <= Math.abs(event.deltaX)
      )
        return;
      cancelSnap();
      timer = window.setTimeout(() => {
        const headerBottom =
          document.querySelector('.ielts-site-header')?.getBoundingClientRect()
            .bottom ?? 0;
        for (const section of sections) {
          const offset = section.getBoundingClientRect().top - headerBottom;
          if (Math.abs(offset) > 240 || offset * Math.sign(event.deltaY) < 2)
            continue;
          window.scrollTo({ top: window.scrollY + offset, behavior: 'smooth' });
          break;
        }
      }, 150);
    };
    window.addEventListener('wheel', snapAfterWheel, {
      passive: true,
      signal: listeners.signal,
    });
    window.addEventListener('keydown', cancelSnap, {
      signal: listeners.signal,
    });
    const stop = () => animations.forEach((a) => a.cancel());
    preference.addEventListener('change', stop);
    return () => {
      listeners.abort();
      cancelSnap();
      observer.disconnect();
      stop();
      preference.removeEventListener('change', stop);
    };
  }, []);
  return (
    <div className="ielts-public-landing" ref={root}>
      {children}
    </div>
  );
}
