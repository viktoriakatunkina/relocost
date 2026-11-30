"use client";

import { useMemo, useState } from "react";
import type { Price, PriceCategory } from "@/lib/types";
import { applyHousehold, budgetBreakdown } from "@/lib/budget-breakdown";
import { HOUSEHOLD_PRESETS, type HouseholdPresetKey } from "@/lib/household";
import { formatRub } from "@/lib/cities";
import { typo } from "@/lib/typography";
import { CITY_PACKAGES, isUnlocked, useUnlocked } from "@/lib/unlocked";
import { ProgressBar } from "./ProgressBar";
import { LockedRow } from "./LockedRow";
import { StatCard } from "./StatCard";

const SLICE_FILL: Record<string, string> = {
  rent: "bg-rd-copper",
  food: "bg-rd-good",
  transport: "bg-rd-copper-dark",
  utilities: "bg-rd-ink-soft",
};

// Секция 07 «Бюджет от»: сегмент 1 человек / Пара / Семья с ребёнком
// пересчитывает суммы по-настоящему (lib/household.ts, та же формула, что
// на боевой странице) — не макет.
export function HouseholdBudget({
  prices,
  cityName,
  slug,
  costIndex,
}: {
  prices: Record<PriceCategory, Price[]>;
  cityName: string;
  slug: string;
  costIndex?: number | null;
}) {
  const unlocked = useUnlocked(slug);
  const opened = isUnlocked(unlocked, "budget");
  const [preset, setPreset] = useState<HouseholdPresetKey>("solo");
  const base = budgetBreakdown(prices);
  const activePreset = HOUSEHOLD_PRESETS.find((p) => p.key === preset) ?? HOUSEHOLD_PRESETS[0];
  const data = useMemo(
    () => (base ? applyHousehold(base, activePreset.household) : null),
    [base, activePreset.household],
  );
  if (!data) return null;
  const budgetPkg = CITY_PACKAGES.budget;

  return (
    <div>
      <p className="text-rd-ink-soft text-lg mb-8 max-w-2xl [text-wrap:pretty]">
        {typo(
          `Самый экономичный сценарий жизни в ${cityName}: аренда на окраине, продукты, проездной и коммуналка с интернетом и связью. Выберите состав — цифры пересчитаются.`,
        )}
      </p>

      <div
        role="tablist"
        aria-label="Состав домохозяйства"
        className="inline-flex flex-wrap gap-1.5 rounded-[100px] bg-rd-card border border-rd-line p-1.5 mb-8"
      >
        {HOUSEHOLD_PRESETS.map((p) => {
          const active = p.key === preset;
          return (
            <button
              key={p.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setPreset(p.key)}
              className={`px-4 py-2 rounded-[100px] text-sm font-medium transition min-h-[44px] sm:min-h-0 ${
                active ? "bg-rd-copper text-rd-ink" : "text-rd-ink-soft hover:text-rd-ink"
              }`}
            >
              {p.label}
            </button>
          );
        })}
      </div>

      <div className="rounded-[22px] border border-rd-line bg-rd-card p-6 md:p-9">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 mb-5">
          <p className="text-rd-copper-dark text-sm uppercase tracking-[0.14em] font-semibold">
            Бюджет «от» в месяц · {activePreset.label}
          </p>
          {costIndex != null && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-[100px] bg-rd-sand border border-rd-line text-rd-ink-soft text-[14px] font-medium normal-case">
              Индекс {costIndex} · Москва = 100
            </span>
          )}
        </div>

        <StatCard value={formatRub(data.total)} blurred={!opened} />

        <div className="mt-6 flex h-3.5 w-full overflow-hidden rounded-[100px] bg-rd-track">
          {data.slices.map((s, i) => (
            <div
              key={s.key}
              className={`h-full ${SLICE_FILL[s.key]} ${i > 0 ? "border-l-2 border-rd-card" : ""}`}
              style={{ width: `${(s.pct * 100).toFixed(1)}%` }}
              aria-hidden
            />
          ))}
        </div>

        {opened ? (
          <ul className="mt-7 space-y-4">
            {data.slices.map((s) => (
              <li key={s.key} className="grid grid-cols-12 items-center gap-3">
                <span className="col-span-4 text-rd-ink text-sm">{s.label}</span>
                <div className="col-span-6">
                  <ProgressBar pct={s.pct * 100} fillClassName={SLICE_FILL[s.key]} height="h-2" />
                </div>
                <span className="col-span-2 text-right tabular-nums text-rd-ink font-semibold text-sm">
                  {formatRub(s.amount)}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <div className="mt-7">
            <LockedRow slug={slug} pkg="budget" cityName={cityName} hint="Точные суммы и доля каждой категории — в детальной разбивке.">
              <ul className="space-y-4">
                {data.slices.map((s) => (
                  <li key={s.key} className="grid grid-cols-12 items-center gap-3">
                    <span className="col-span-4 text-rd-ink text-sm">{s.label}</span>
                    <div className="col-span-6">
                      <ProgressBar pct={s.pct * 100} fillClassName={SLICE_FILL[s.key]} height="h-2" />
                    </div>
                    <span className="col-span-2 text-right tabular-nums text-rd-ink font-semibold text-sm">
                      {formatRub(s.amount)}
                    </span>
                  </li>
                ))}
              </ul>
            </LockedRow>
          </div>
        )}

        <p className="mt-7 pt-6 border-t border-rd-line text-rd-muted text-sm [text-wrap:pretty]">
          {typo(
            `Оценка для состава «${activePreset.label.toLowerCase()}»: цифры ориентировочные, по курсу начала 2026 года. Точный бюджет с медициной, кафе и развлечениями — в калькуляторе ниже, за ${budgetPkg.price} ₽.`,
          )}
        </p>
      </div>
    </div>
  );
}
