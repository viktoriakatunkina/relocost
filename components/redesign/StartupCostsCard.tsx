"use client";

import { useState } from "react";
import type { Price, PriceCategory } from "@/lib/types";
import { formatRub } from "@/lib/cities";
import { calcStartupCosts } from "@/lib/relocation-costs";
import { CITY_PACKAGES } from "@/lib/unlocked";
import { PaymentModal } from "@/components/freemium/PaymentModal";
import { typo } from "@/lib/typography";
import { useUnlocked, isUnlocked } from "@/lib/unlocked";
import { StatCard } from "./StatCard";

function pick(arr: Price[], match: (p: Price) => boolean): Price | undefined {
  return arr.find(match);
}

// Секция 11 «Стартовые расходы»: итог + 4 закрытые строки, примечание
// мелким текстом. Данные — lib/relocation-costs.ts (та же честная зона-логика,
// без выдуманных точных цен на авиабилеты).
export function StartupCostsCard({
  prices,
  cityName,
  slug,
  countrySlug,
  visaFree,
}: {
  prices: Record<PriceCategory, Price[]>;
  cityName: string;
  slug: string;
  countrySlug: string | null;
  visaFree: boolean;
}) {
  const unlocked = useUnlocked(slug);
  const budgetUnlocked = isUnlocked(unlocked, "budget");
  const budgetPkg = CITY_PACKAGES.budget;
  const [open, setOpen] = useState(false);

  const rent = prices.rent ?? [];
  const okraina = pick(rent, (p) => p.item_name_ru.includes("окраине"));
  const room = pick(rent, (p) => p.item_name_ru === "Комната");
  const depositSource = okraina
    ? { min: okraina.price_min, max: okraina.price_max }
    : room
      ? { min: room.price_min, max: room.price_max }
      : null;
  const costs = calcStartupCosts({ countrySlug, visaFree, depositSource });

  const rows = [
    { key: "flight", label: "Перелёт", min: costs.flight.min, max: costs.flight.max, note: costs.flight.note },
    ...(costs.deposit ? [{ key: "deposit", label: "Депозит + первый месяц аренды", min: costs.deposit.min, max: costs.deposit.max, note: costs.deposit.note }] : []),
    { key: "visa", label: "Виза/оформление", min: costs.visa.min, max: costs.visa.max, note: costs.visa.note },
    { key: "settling", label: "Обустройство на месте", min: costs.settlingIn.min, max: costs.settlingIn.max, note: costs.settlingIn.note },
  ];

  return (
    <div className="rounded-[22px] border border-rd-line bg-rd-card p-6 md:p-9">
      <StatCard
        label="Итого на старте"
        value={
          <>
            {formatRub(costs.totalMin)}
            <span className="text-[0.5em] mx-1">–</span>
            {formatRub(costs.totalMax)}
          </>
        }
        blurred={!budgetUnlocked}
      />

      <ul className="mt-7 space-y-2.5">
        {rows.map((r) =>
          budgetUnlocked ? (
            <li key={r.key} className="flex flex-col gap-0.5 sm:flex-row sm:items-center sm:justify-between rounded-xl bg-rd-sand/60 px-3.5 py-3">
              <span className="text-rd-ink text-sm">{r.label}</span>
              <span className="flex flex-col sm:items-end shrink-0">
                <span className="text-rd-ink font-semibold tabular-nums text-sm">
                  {r.min === r.max ? formatRub(r.min) : `${formatRub(r.min)} – ${formatRub(r.max)}`}
                </span>
                <span className="text-rd-muted text-sm">{r.note}</span>
              </span>
            </li>
          ) : (
            <button
              key={r.key}
              type="button"
              onClick={() => setOpen(true)}
              className="w-full flex items-center justify-between gap-3 rounded-xl border border-rd-copper-dark/20 bg-rd-copper/[0.05] px-3.5 py-3 text-left min-h-[44px]"
            >
              <span className="text-rd-ink-soft text-sm">{r.label}</span>
              <span className="text-rd-copper-dark text-sm font-medium shrink-0">Купить полный список</span>
            </button>
          ),
        )}
      </ul>

      {!budgetUnlocked && (
        <div className="mt-4 bg-rd-sand/70 border border-rd-copper-dark/25 rounded-2xl px-5 py-4 text-center">
          <p className="text-rd-ink font-prata text-lg mb-1">Полная раскладка на старт</p>
          <p className="text-rd-ink-soft text-sm mb-3 leading-snug">
            Перелёт, депозит, виза и обустройство — точные диапазоны в пакете «{budgetPkg.label}»
          </p>
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="inline-block px-5 py-2.5 rounded-[100px] bg-rd-copper text-rd-ink font-semibold text-sm min-h-[44px]"
          >
            Получить расчёт — {budgetPkg.price} ₽
          </button>
        </div>
      )}

      <p className="mt-7 pt-6 border-t border-rd-line text-rd-muted text-sm [text-wrap:pretty]">
        {typo(
          "Ориентировочные диапазоны: перелёт и виза — по открытым данным агрегаторов на сентябрь 2026, эконом-класс, одна сторона; депозит и аренда — из базы Relocost для этого города.",
        )}
      </p>

      <PaymentModal slug={slug} pkg={open ? "budget" : null} onClose={() => setOpen(false)} cityName={cityName} />
    </div>
  );
}
