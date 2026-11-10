"use client";

import { useEffect, useRef, useState } from "react";
import { Link } from "@/i18n/navigation";

/**
 * Мобильный sticky-CTA в конце статьи блога (денежная ссылка на калькулятор
 * города/поиск) — вынесен из app/[locale]/blog/[slug]/page.tsx в отдельный
 * client component ради одной вещи: измерить свою высоту и записать её в ту
 * же CSS-переменную --sticky-bar-height, что уже пишет components/freemium/
 * StickyBar.tsx на страницах city/country (components/Footer.tsx читает её
 * как свой padding-bottom, components/blog/EmailSignup.tsx — как нижний
 * отступ формы подписки).
 *
 * 2026-11-10 (SEO/UX-аудит, header-forms-ux-1): на статьях блога этот бар
 * раньше НЕ писал переменную вообще (просто fixed div без измерения) — из-за
 * этого EmailSignupInline, который рендерится прямо перед футером, заезжал
 * ПОД этот бар на мобильном: кнопка "Получить" была физически недостижима
 * для клика (подтверждено hit-test'ом через headless Chrome). Решение —
 * ровно тот же паттерн ResizeObserver, что уже есть в StickyBar.tsx, просто
 * применённый и здесь, а не новая переменная — EmailSignupInline уже читает
 * --sticky-bar-height и чинить его отдельно не нужно.
 */
export function BlogStickyCta({
  href,
  label,
}: {
  href: string;
  label: string;
}) {
  const barRef = useRef<HTMLDivElement | null>(null);
  const [barHeight, setBarHeight] = useState(0);

  useEffect(() => {
    const el = barRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const obs = new ResizeObserver((entries) => {
      const h = entries[0]?.borderBoxSize?.[0]?.blockSize ?? entries[0]?.contentRect.height;
      if (h) setBarHeight(h);
    });
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    document.documentElement.style.setProperty("--sticky-bar-height", `${barHeight}px`);
    return () => {
      document.documentElement.style.setProperty("--sticky-bar-height", "0px");
    };
  }, [barHeight]);

  return (
    <div ref={barRef} className="md:hidden fixed bottom-0 inset-x-0 z-40 px-3 pb-3">
      <Link
        href={href}
        className="flex items-center justify-between gap-3 w-full rounded-2xl bg-surface-elevated/95 backdrop-blur-md border border-copper/30 shadow-2xl px-5 py-3.5 text-cream hover:border-copper/60 transition"
      >
        <span className="text-sm font-medium leading-snug">{label}</span>
        <span className="shrink-0 px-4 py-2 rounded-pill bg-copper text-pine-tree font-semibold text-sm hover:bg-brandy transition">
          Открыть
        </span>
      </Link>
    </div>
  );
}
