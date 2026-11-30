"use client";

import { useEffect, useState } from "react";

/**
 * Кнопка «Наверх» — появляется после существенного скролла вниз, уводит к
 * началу страницы. Добавлена из-за очень длинных страниц на мобиле (аудит
 * вёрстки, п.23: страница города ~34 700px, /rating — 26 100px без
 * пагинации, /news — 62 400px) — без неё вернуться к шапке/навигации можно
 * было только долгим свайпом.
 *
 * bottom привязан к той же CSS-переменной `--sticky-bar-height`, что уже
 * пишут StickyBar.tsx (город/страна) и BlogStickyCta.tsx (статьи блога) —
 * кнопка всегда плавает НАД этими панелями, а не под ними, на страницах,
 * где их нет, переменная отсутствует и используется fallback 0px.
 */
export function BackToTop() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    function onScroll() {
      setVisible(window.scrollY > 900);
    }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  if (!visible) return null;

  return (
    <button
      type="button"
      onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
      aria-label="Наверх страницы"
      className="fixed right-3 sm:right-6 z-30 flex items-center justify-center w-11 h-11 rounded-full bg-surface-elevated/90 backdrop-blur-md border border-cream/15 text-brandy/85 shadow-card hover:text-cream hover:border-copper/40 transition"
      style={{ bottom: "calc(var(--sticky-bar-height, 0px) + 0.75rem)" }}
    >
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <line x1="12" y1="19" x2="12" y2="5" />
        <polyline points="5 12 12 5 19 12" />
      </svg>
    </button>
  );
}
