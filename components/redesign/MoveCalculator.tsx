"use client";

import { useMemo, useState } from "react";
import type { Price, PriceCategory } from "@/lib/types";
import { formatRub } from "@/lib/cities";
import { typo } from "@/lib/typography";
import { CITY_PACKAGES, isUnlocked, useUnlocked } from "@/lib/unlocked";
import { LIFESTYLE_OPTIONS, lineMinMax, type Lifestyle } from "./calculatorLogic";
import { LockedRow } from "./LockedRow";
import { StatCard } from "./StatCard";

// Секция 09 «Калькулятор переезда»: Эконом/Стандарт/Комфорт слева, строки
// расходов и итог справа (десктоп) — на моб. друг под другом. Формулы те же,
// что на боевой странице (см. calculatorLogic.ts).
export function MoveCalculator({
  slug,
  prices,
  cityName,
}: {
  slug: string;
  prices: Record<PriceCategory, Price[]>;
  cityName: string;
}) {
  const [lifestyle, setLifestyle] = useState<Lifestyle>("standard");
  const result = useMemo(() => lineMinMax(prices, lifestyle), [prices, lifestyle]);
  const unlocked = useUnlocked(slug);
  const opened = isUnlocked(unlocked, "budget");
  const budget = CITY_PACKAGES.budget;

  // JSX-переменная, не компонент: react-hooks/static-components не разрешает
  // объявлять функции-компоненты внутри render (теряют состояние на каждый
  // ререндер) — здесь не нужен свой state, поэтому достаточно готового JSX,
  // переиспользуемого в двух местах ниже (открыто/заперто).
  const rows = (
    <ul className="space-y-3">
      {result.lines.map((l) => (
        <li key={l.category} className="flex items-center justify-between gap-3 border-b border-rd-line pb-3 last:border-0 last:pb-0">
          <span className="text-rd-ink text-sm min-w-0 flex-1 [text-wrap:pretty]">{l.label}</span>
          <span className="tabular-nums whitespace-nowrap shrink-0 text-sm">
            <span className="text-rd-muted">{formatRub(l.min)}</span>
            <span className="text-rd-muted mx-1.5">—</span>
            <span className="text-rd-ink font-semibold">{formatRub(l.max)}</span>
          </span>
        </li>
      ))}
    </ul>
  );

  return (
    <div className="grid md:grid-cols-[280px_minmax(0,1fr)] gap-6 md:gap-8">
      <div className="flex md:flex-col gap-2 overflow-x-auto md:overflow-visible scrollbar-none">
        {LIFESTYLE_OPTIONS.map((opt) => {
          const active = lifestyle === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => setLifestyle(opt.id)}
              className={`shrink-0 md:shrink text-left p-4 rounded-2xl border transition min-w-[220px] md:min-w-0 min-h-[44px] ${
                active ? "bg-rd-copper/15 border-rd-copper-dark/50" : "bg-rd-card border-rd-line hover:border-rd-copper-dark/30"
              }`}
            >
              <div className={`font-prata text-xl mb-1 ${active ? "text-rd-copper-dark" : "text-rd-ink"}`}>{opt.label}</div>
              <p className="text-rd-ink-soft text-sm leading-snug [text-wrap:pretty]">{typo(opt.hint)}</p>
            </button>
          );
        })}
      </div>

      <div className="rounded-[22px] border border-rd-line bg-rd-card p-6 md:p-8">
        {opened ? (
          rows
        ) : (
          <LockedRow slug={slug} pkg="budget" cityName={cityName} hint="Построчная разбивка и точный итог — в детальном расчёте.">
            {rows}
          </LockedRow>
        )}

        <div className="pt-6 mt-6 border-t border-rd-line flex flex-col md:flex-row md:items-end md:justify-between gap-4">
          <StatCard
            label="Итого за месяц"
            value={
              <>
                {formatRub(result.totalMin)}
                <span className="text-[0.5em] mx-1">–</span>
                {formatRub(result.totalMax)}
              </>
            }
            blurred={!opened}
          />
          <p className="text-rd-muted text-sm md:text-right md:max-w-xs [text-wrap:pretty]">
            {typo(`Точный бюджет с медициной, развлечениями и сравнением — в пакете «${budget.label}», ${budget.price} ₽.`)}
          </p>
        </div>
      </div>
    </div>
  );
}
