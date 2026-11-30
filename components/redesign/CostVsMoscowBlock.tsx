"use client";

import { useEffect, useRef, useState } from "react";
import type { MoscowComparison } from "@/lib/moscow-baseline";
import { moscowCostIndex } from "@/lib/moscow-baseline";
import { DivergentBar } from "./ProgressBar";
import { StatCard } from "./StatCard";

function pctLabel(diff: number): string {
  const v = Math.round(Math.abs(diff) * 100);
  if (v === 0) return "так же, как в Москве";
  return `${v}% ${diff < 0 ? "дешевле" : "дороже"}`;
}

const FULL_AT = 0.7;

// Секция 13 «Город против Москвы»: индекс крупно + дивергентные бары от
// центральной оси (тёмная секция, pine).
export function CostVsMoscowBlock({ comparison }: { comparison: MoscowComparison }) {
  const { rows, avgDiff } = comparison;
  const ref = useRef<HTMLDivElement | null>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduce || !("IntersectionObserver" in window)) {
      setInView(true);
      return;
    }
    const obs = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            setInView(true);
            obs.disconnect();
          }
        }
      },
      { threshold: 0.2 },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const index = moscowCostIndex(avgDiff);

  return (
    <div ref={ref} className="rounded-[22px] border border-rd-pine-2 bg-rd-pine-2/60 p-6 md:p-9">
      <div className="flex items-center gap-4 mb-8 pb-7 border-b border-rd-dark-caption/15">
        <StatCard value={index} tone="dark" />
        <span className="text-rd-dark-caption text-sm leading-snug">
          Индекс стоимости жизни
          <br />
          <span className="text-rd-dark-caption/70">Москва = 100</span>
        </span>
      </div>
      <ul className="space-y-7">
        {rows.map((r) => {
          const cheaperRow = r.diff < 0;
          const fill = Math.min(100, (Math.abs(r.diff) / FULL_AT) * 100);
          return (
            <li key={r.key}>
              <div className="flex items-baseline justify-between gap-3 mb-2.5">
                <span className="text-rd-dark-text">{r.label}</span>
                <span className={`text-sm font-semibold tabular-nums ${cheaperRow ? "text-rd-good" : "text-rd-copper"}`}>
                  {pctLabel(r.diff)}
                </span>
              </div>
              <DivergentBar pct={inView ? fill : 0} cheaper={cheaperRow} />
            </li>
          );
        })}
      </ul>
      <div className="flex items-center gap-5 mt-8 pt-6 border-t border-rd-dark-caption/15 text-sm text-rd-dark-caption">
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-rd-good" aria-hidden />
          дешевле
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-rd-copper" aria-hidden />
          дороже
        </span>
        <span className="ml-auto text-right">Москва — точка отсчёта, цены начала 2026 года</span>
      </div>
    </div>
  );
}
