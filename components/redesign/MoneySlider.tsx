"use client";

import { useState } from "react";
import { formatRub } from "@/lib/cities";
import { typo } from "@/lib/typography";
import { useUnlocked, isUnlocked } from "@/lib/unlocked";
import { ShareButton } from "@/components/ShareButton";
import { LockedRow } from "./LockedRow";
import { StatCard } from "./StatCard";

const MIN = 30_000;
const MAX = 400_000;
const STEP = 5_000;
const DEFAULT = 100_000;

// Секция 14 «Сколько денег нужно»: рабочий слайдер — живой пересчёт
// эквивалента бюджета относительно Москвы (та же формула, что на боевой
// странице, lib/moscow-baseline.ts avgDiff).
export function MoneySlider({ slug, cityName, avgDiff }: { slug: string; cityName: string; avgDiff: number }) {
  const unlocked = useUnlocked(slug);
  const opened = isUnlocked(unlocked, "budget");
  const [budget, setBudget] = useState(DEFAULT);
  const equivalent = Math.max(0, Math.round((budget * (1 + avgDiff)) / 1000) * 1000);
  const pct = Math.round(Math.abs(avgDiff) * 100);
  const cheaper = avgDiff < 0;
  const verdict = pct === 0 ? "примерно столько же" : cheaper ? `на ${pct}% меньше` : `на ${pct}% больше`;
  const hook = `Чтобы жить в ${cityName} как на ${formatRub(budget)} в Москве, нужно ~${formatRub(equivalent)}/мес`;

  return (
    <div className="rounded-[22px] border border-rd-line bg-rd-card p-6 md:p-9">
      <label className="block">
        <div className="flex items-baseline justify-between gap-3 mb-3">
          <span className="text-rd-ink-soft text-sm">Ваш бюджет в Москве</span>
          <span className="text-rd-ink font-semibold tabular-nums">
            {formatRub(budget)} <span className="text-rd-muted font-normal text-sm">/мес</span>
          </span>
        </div>
        <input
          type="range"
          min={MIN}
          max={MAX}
          step={STEP}
          value={budget}
          onChange={(e) => setBudget(Number(e.target.value))}
          className="w-full accent-[#D9824F] cursor-pointer"
          aria-label="Ваш бюджет в Москве, рублей в месяц"
        />
      </label>

      <div className="mt-8 pt-7 border-t border-rd-line text-center">
        <p className="text-rd-muted text-sm mb-1">Чтобы жить как в Москве,</p>
        <p className="text-rd-ink font-medium text-lg mb-6">в {cityName} нужно</p>

        {opened ? (
          <>
            <StatCard value={formatRub(equivalent)} suffix="/мес" />
            <div className="text-rd-muted text-sm mt-4">это {verdict}, чем в Москве</div>
            <div className="mt-6 flex justify-center">
              {/* ShareButton — боевой компонент на старой тёмной палитре
                  (text-brandy и т.п.) — не трогаем его стили (правило "не
                  переписывать боевые компоненты"), просто даём ему тёмную
                  подложку, чтобы текст был читаем на светлом фоне редизайна. */}
              <div className="inline-flex rounded-[100px] bg-rd-ink p-1">
                <ShareButton title={hook} text={hook} variant="ghost" />
              </div>
            </div>
          </>
        ) : (
          <LockedRow slug={slug} pkg="budget" cityName={cityName} hint="Точная сумма пересчитывается под Ваш бюджет — с полной разбивкой по категориям." hideUnderlay>
            <StatCard value={formatRub(equivalent)} suffix="/мес" />
            <div className="text-rd-muted text-sm mt-4">это {verdict}, чем в Москве</div>
          </LockedRow>
        )}
      </div>

      <p className="mt-7 pt-6 border-t border-rd-line text-sm text-rd-muted [text-wrap:pretty]">
        {typo(
          "Оценка по средней разнице повседневных трат относительно Москвы — на курс начала 2026 года. Точный бюджет под Ваш стиль — в калькуляторе выше.",
        )}
      </p>
    </div>
  );
}
