"use client";

import { useEffect, useState } from "react";
import {
  CITY_PACKAGES,
  lockedRemaining,
  useUnlocked,
} from "@/lib/unlocked";
import { PaymentModal } from "@/components/freemium/PaymentModal";
import type { CityPackageType } from "@/lib/unlocked";

// Нижняя плашка на мобиле (≤72px + safe-area) — "Всё о городе — N ₽ · Пакеты ·
// Открыть". Появляется после первого экрана, прячется, когда на экране уже
// есть другой платный CTA (data-paywall-cta — тот же маркер, что у LockedRow
// и у остальных платных блоков) — чтобы не дублировать два предложения
// одновременно (см. тот же приём в боевом StickyBar.tsx). На десктопе эта
// плашка не рендерится вовсе — там CTA пакета стоит в липкой боковой колонке
// рядом с длинным текстом (см. секцию "Жизнь в городе" на странице).
export function StickyBuyBar({
  slug,
  isForeign,
  cityName,
}: {
  slug: string;
  isForeign: boolean;
  cityName?: string;
}) {
  const unlocked = useUnlocked(slug);
  const remaining = lockedRemaining(unlocked, isForeign);
  const remainingKey = remaining.join(",");
  const [pastHero, setPastHero] = useState(false);
  const [hiddenByOverlap, setHiddenByOverlap] = useState(false);
  const [open, setOpen] = useState<CityPackageType | null>(null);

  useEffect(() => {
    const onScroll = () => setPastHero(window.scrollY > window.innerHeight * 0.6);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    const mq = window.matchMedia("(max-width: 767px)");
    let observer: IntersectionObserver | null = null;
    const visible = new Set<Element>();
    const setup = () => {
      observer?.disconnect();
      visible.clear();
      setHiddenByOverlap(false);
      if (!mq.matches) return;
      const targets = document.querySelectorAll<HTMLElement>("[data-paywall-cta]");
      if (targets.length === 0) return;
      observer = new IntersectionObserver(
        (entries) => {
          for (const e of entries) {
            if (e.isIntersecting) visible.add(e.target);
            else visible.delete(e.target);
          }
          setHiddenByOverlap(visible.size > 0);
        },
        { threshold: 0.2 },
      );
      targets.forEach((t) => observer!.observe(t));
    };
    setup();
    mq.addEventListener("change", setup);
    return () => {
      mq.removeEventListener("change", setup);
      observer?.disconnect();
    };
    // remainingKey — стабильная строка вместо массива/объекта как dependency,
    // чтобы пересобирать набор наблюдаемых [data-paywall-cta] при изменении
    // состава оставшихся пакетов (тот же приём, что в боевом StickyBar.tsx).
  }, [remainingKey]);

  if (remaining.length === 0 || !pastHero || hiddenByOverlap) return null;
  const bundle = CITY_PACKAGES.bundle;

  return (
    <>
      <div
        className="md:hidden fixed bottom-0 inset-x-0 z-40 pb-[env(safe-area-inset-bottom)]"
        style={{ maxHeight: "72px" }}
      >
        <div className="h-[72px] bg-rd-ink/92 backdrop-blur-md border-t border-rd-copper/30 px-4 flex items-center justify-between gap-3">
          <span className="text-rd-dark-text text-sm min-w-0 truncate">
            Всё о {cityName ?? "городе"} — {bundle.price}&nbsp;₽
          </span>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setOpen("bundle")}
              className="min-h-[44px] px-4 rounded-[100px] bg-rd-copper text-rd-ink text-sm font-semibold"
            >
              Открыть
            </button>
          </div>
        </div>
      </div>
      <PaymentModal slug={slug} pkg={open} onClose={() => setOpen(null)} cityName={cityName} />
    </>
  );
}
