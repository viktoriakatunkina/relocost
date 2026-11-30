"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/**
 * Обёртка хедера, прячущая его при скролле вниз и показывающая при скролле
 * вверх — только там, где в хедере виден бургер, а не десктоп-навигация
 * (< 1280px, синхронизировано с breakpoint'ом xl: в Header.tsx/MobileNav.tsx
 * после п.13 аудита вёрстки — ранее было lg:/1024px). На странице города три
 * липких панели (шапка + якорная навигация CityAnchorNav + нижняя
 * StickyBar) вместе занимали ~36% экрана 375×812 (аудит вёрстки, п.8) —
 * десктоп не трогаем: там навигация в один ряд и места на экране больше,
 * сам аудит проблем с конверсией там не находил.
 *
 * Высота хедера пишется в CSS-переменную `--header-h` на <html> (тот же
 * паттерн, что уже используется в StickyBar.tsx для `--sticky-bar-height`),
 * а `--header-offset` — эффективный отступ для элементов под хедером
 * (CityAnchorNav.tsx): равен высоте хедера, когда он виден, и 0, когда
 * скрыт — так табы сайта плавно занимают его место, а не оставляют пустую
 * полосу сверху.
 */
export function HeaderShell({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const obs = new ResizeObserver((entries) => {
      const h = entries[0]?.borderBoxSize?.[0]?.blockSize ?? entries[0]?.contentRect.height;
      if (h) document.documentElement.style.setProperty("--header-h", `${h}px`);
    });
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    document.documentElement.style.setProperty(
      "--header-offset",
      hidden ? "0px" : "var(--header-h, 65px)",
    );
  }, [hidden]);

  useEffect(() => {
    let lastY = window.scrollY;
    let ticking = false;

    function update() {
      ticking = false;
      const y = window.scrollY;
      const delta = y - lastY;
      const isMobile = window.innerWidth < 1280;
      if (!isMobile) {
        setHidden(false);
      } else if (y < 72) {
        // У самого верха страницы хедер всегда виден — не прячем сразу
        // после загрузки/лёгкого доскролла.
        setHidden(false);
      } else if (delta > 4) {
        setHidden(true);
      } else if (delta < -4) {
        setHidden(false);
      }
      lastY = y;
    }

    function onScroll() {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(update);
    }

    function onResize() {
      if (window.innerWidth >= 1280) setHidden(false);
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  return (
    <header
      ref={ref}
      className="sticky top-0 z-40 border-b hairline bg-pine-tree/75 backdrop-blur-xl transition-transform duration-200 ease-out will-change-transform"
      style={{ transform: hidden ? "translateY(-100%)" : "translateY(0)" }}
    >
      {children}
    </header>
  );
}
