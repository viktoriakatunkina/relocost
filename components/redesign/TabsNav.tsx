"use client";

import { useEffect, useRef, useState } from "react";

export type TabItem = { id: string; label: string };

// Липкие табы разделов: подсвечивают текущий раздел через
// IntersectionObserver, с градиентной маской справа (длинный список на
// мобиле). Повторяет паттерн components/city/CityAnchorNav.tsx, но на новых
// токенах и с id-набором этой страницы (см. ТЗ «Интерактив и адаптив»).
export function TabsNav({ items }: { items: TabItem[] }) {
  const [active, setActive] = useState<string | null>(null);
  const linkRefs = useRef<Record<string, HTMLAnchorElement | null>>({});

  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    const els = items
      .map((a) => document.getElementById(a.id))
      .filter((el): el is HTMLElement => !!el);
    if (!els.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting);
        if (visible.length === 0) return;
        const top = visible.reduce((a, b) =>
          a.boundingClientRect.top <= b.boundingClientRect.top ? a : b,
        );
        setActive(top.target.id);
      },
      { rootMargin: "-140px 0px -70% 0px", threshold: 0 },
    );
    els.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!active) return;
    linkRefs.current[active]?.scrollIntoView({
      behavior: "smooth",
      inline: "nearest",
      block: "nearest",
    });
  }, [active]);

  return (
    <nav
      aria-label="Навигация по разделам"
      className="sticky z-30 bg-rd-paper/95 backdrop-blur-md border-b border-rd-line"
      style={{ top: "var(--header-offset, var(--header-h, 65px))" }}
    >
      <div className="max-w-[1200px] mx-auto px-5 sm:px-8 relative">
        <div
          className="flex items-center gap-2 overflow-x-auto py-3 scrollbar-none"
          style={{
            WebkitMaskImage: "linear-gradient(to right, #000 88%, transparent)",
            maskImage: "linear-gradient(to right, #000 88%, transparent)",
          }}
        >
          {items.map((a) => (
            <a
              key={a.id}
              ref={(el) => {
                linkRefs.current[a.id] = el;
              }}
              href={`#${a.id}`}
              className={[
                "shrink-0 px-4 py-1.5 rounded-[100px] border text-sm whitespace-nowrap transition-all duration-200 min-h-[36px] flex items-center",
                active === a.id
                  ? "border-rd-copper-dark/60 bg-rd-copper/15 text-rd-ink font-medium"
                  : "border-rd-line text-rd-ink-soft hover:text-rd-ink hover:border-rd-copper-dark/40",
              ].join(" ")}
            >
              {a.label}
            </a>
          ))}
        </div>
      </div>
    </nav>
  );
}
