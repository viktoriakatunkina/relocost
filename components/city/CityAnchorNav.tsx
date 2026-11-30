"use client";

import { useEffect, useRef, useState } from "react";
import { Link } from "@/i18n/navigation";

// Горизонтальная якорная навигация под QuickFacts.
// Sticky при скролле; на мобиле — горизонтальный скролл без стрелок.

const ALL_ANCHORS = [
  { id: "calculator", label: "Калькулятор", always: true },
  { id: "prices", label: "Цены", always: true },
  { id: "visa", label: "Виза", always: false, foreignOnly: true },
  { id: "pros-cons", label: "За и против", always: true },
  { id: "reviews", label: "Опыт переехавших", always: true },
  { id: "faq", label: "FAQ", always: true },
] as const;

export function CityAnchorNav({
  isForeign,
  tripHref,
}: {
  isForeign: boolean;
  /** Ссылка на /city/[slug]/trip — передаётся вызывающей страницей только
   *  для городов с контентом маршрутов (lib/city-routes.ts) и только на ru
   *  (страница не переведена). Компонент не знает о CITY_ROUTES/локали. */
  tripHref?: string;
}) {
  const anchors = ALL_ANCHORS.filter(
    (a) => a.always || (a.foreignOnly && isForeign),
  );

  const [active, setActive] = useState<string | null>(null);
  const linkRefs = useRef<Record<string, HTMLAnchorElement | null>>({});

  // Какой раздел сейчас в кадре — подсвечиваем соответствующий таб и
  // автоматически докручиваем его в зону видимости горизонтального
  // скролла (аудит вёрстки, п.8: табы обрезаны справа без подсказки,
  // активный пункт при скролле страницы мог быть вообще не виден).
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    const ids = anchors.map((a) => a.id);
    const els = ids
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => !!el);
    if (!els.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting);
        if (visible.length === 0) return;
        // Среди пересекающих зону — секция, чей верх ближе к верху
        // вьюпорта: простая и устойчивая эвристика для длинной страницы.
        const top = visible.reduce((a, b) =>
          a.boundingClientRect.top <= b.boundingClientRect.top ? a : b,
        );
        setActive(top.target.id);
      },
      { rootMargin: "-120px 0px -70% 0px", threshold: 0 },
    );
    els.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- anchors зависит только от isForeign
  }, [isForeign]);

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
      className="sticky z-30 bg-pine-tree/90 backdrop-blur-md border-b border-cream/8"
      // top синхронизирован с HeaderShell.tsx: --header-offset — высота
      // хедера, когда он виден, и 0, когда скрыт при скролле вниз на
      // мобиле — табы плавно занимают освободившееся место, а не остаются
      // с постоянным пустым зазором сверху (аудит вёрстки, п.8).
      style={{ top: "var(--header-offset, var(--header-h, 65px))" }}
    >
      <div className="max-w-6xl mx-auto px-6 relative">
        <div
          className="flex items-center gap-2 overflow-x-auto py-3 scrollbar-none"
          style={{
            WebkitMaskImage: "linear-gradient(to right, #000 88%, transparent)",
            maskImage: "linear-gradient(to right, #000 88%, transparent)",
          }}
        >
          {anchors.map((a) => (
            <a
              key={a.id}
              ref={(el) => {
                linkRefs.current[a.id] = el;
              }}
              href={`#${a.id}`}
              className={[
                "shrink-0 px-4 py-1.5 rounded-pill border text-sm whitespace-nowrap transition-all duration-200",
                active === a.id
                  ? "border-copper/60 bg-copper/15 text-cream"
                  : "border-cream/20 text-brandy/75 hover:text-cream hover:border-cream/50 hover:bg-cream/5",
              ].join(" ")}
            >
              {a.label}
            </a>
          ))}
          {tripHref && (
            <Link
              href={tripHref}
              className="shrink-0 px-4 py-1.5 rounded-pill border border-copper/40 text-copper text-sm whitespace-nowrap hover:border-copper/70 hover:bg-copper/10 transition-all duration-200"
            >
              Маршруты на день
            </Link>
          )}
        </div>
      </div>
    </nav>
  );
}
