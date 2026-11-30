"use client";

import { useState } from "react";
import type { Price, PriceCategory } from "@/lib/types";
import { CATEGORY_LABELS, CATEGORY_ORDER } from "@/lib/prices";
import { formatRub } from "@/lib/cities";
import { CITY_PACKAGES, isUnlocked, useUnlocked } from "@/lib/unlocked";
import { PaymentModal } from "@/components/freemium/PaymentModal";

// Секция 10 «Цены по категориям»: чипы переключают таблицу, первые 3 строки
// открыты, остальные размыты + CTA (ТЗ).
export function CategoryPrices({ prices, slug }: { prices: Record<PriceCategory, Price[]>; slug: string }) {
  const unlocked = useUnlocked(slug);
  const budgetUnlocked = isUnlocked(unlocked, "budget");
  const [open, setOpen] = useState(false);
  const categoriesWithData = CATEGORY_ORDER.filter((c) => prices[c]?.length > 0);
  const [active, setActive] = useState<PriceCategory>(categoriesWithData[0] ?? "rent");
  const rows = prices[active] ?? [];
  const FREE_ROWS = 3;
  const freeRows = rows.slice(0, FREE_ROWS);
  const lockedRows = rows.slice(FREE_ROWS);

  return (
    <>
      <div className="flex gap-2 overflow-x-auto pb-3 mb-6 -mx-5 px-5 sm:mx-0 sm:px-0 scrollbar-none">
        {categoriesWithData.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setActive(c)}
            className={`shrink-0 px-4 py-2 rounded-[100px] border text-sm font-medium transition min-h-[40px] ${
              active === c
                ? "bg-rd-copper text-rd-ink border-rd-copper"
                : "bg-rd-card border-rd-line text-rd-ink-soft hover:border-rd-copper-dark/40"
            }`}
          >
            {CATEGORY_LABELS[c]}
          </button>
        ))}
      </div>

      <div className="relative rounded-[22px] border border-rd-line bg-rd-card overflow-hidden">
        <ul>
          {freeRows.map((p, i) => (
            <li
              key={p.id}
              className={`flex items-center justify-between px-5 md:px-7 py-4 ${
                i < freeRows.length - 1 || (lockedRows.length > 0 && !budgetUnlocked) ? "border-b border-rd-line" : ""
              }`}
            >
              <span className="text-rd-ink min-w-0 flex-1 truncate text-sm">{p.item_name_ru}</span>
              <span className="tabular-nums flex items-baseline gap-1 shrink-0 ml-3 whitespace-nowrap text-sm">
                <span className="text-rd-muted">{formatRub(p.price_min)}</span>
                <span className="text-rd-muted">—</span>
                <span className="text-rd-ink font-semibold">{formatRub(p.price_max)}</span>
              </span>
            </li>
          ))}
        </ul>

        {lockedRows.length > 0 && (
          budgetUnlocked ? (
            <ul>
              {lockedRows.map((p, i) => (
                <li key={p.id} className={`flex items-center justify-between px-5 md:px-7 py-4 ${i < lockedRows.length - 1 ? "border-b border-rd-line" : ""}`}>
                  <span className="text-rd-ink min-w-0 flex-1 truncate text-sm">{p.item_name_ru}</span>
                  <span className="tabular-nums flex items-baseline gap-1 shrink-0 ml-3 whitespace-nowrap text-sm">
                    <span className="text-rd-muted">{formatRub(p.price_min)}</span>
                    <span className="text-rd-muted">—</span>
                    <span className="text-rd-ink font-semibold">{formatRub(p.price_max)}</span>
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <div className="relative">
              <ul className="pointer-events-none select-none" style={{ filter: "blur(4px)" }} aria-hidden>
                {lockedRows.slice(0, 5).map((p, i) => (
                  <li key={p.id} className={`flex items-center justify-between px-5 md:px-7 py-4 ${i < Math.min(lockedRows.length, 5) - 1 ? "border-b border-rd-line" : ""}`}>
                    <span className="text-rd-ink min-w-0 flex-1 truncate text-sm">{p.item_name_ru}</span>
                    <span className="tabular-nums flex items-baseline gap-1 shrink-0 ml-3 whitespace-nowrap text-sm">
                      <span className="text-rd-muted">{formatRub(p.price_min)}</span>
                      <span className="text-rd-muted">—</span>
                      <span className="text-rd-ink font-semibold">{formatRub(p.price_max)}</span>
                    </span>
                  </li>
                ))}
              </ul>
              <div
                data-paywall-cta
                className="absolute inset-0 bg-gradient-to-t from-rd-card via-rd-card/85 to-transparent flex flex-col items-center justify-end pb-5 px-4"
              >
                <p className="text-rd-ink-soft text-sm mb-3 text-center">
                  + ещё {lockedRows.length} позиций — в полном расчёте расходов
                </p>
                <button
                  type="button"
                  onClick={() => setOpen(true)}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-[100px] bg-rd-copper text-rd-ink font-semibold text-sm min-h-[44px]"
                >
                  Получить полный расчёт — {CITY_PACKAGES.budget.price} ₽
                </button>
              </div>
            </div>
          )
        )}
      </div>
      <PaymentModal slug={slug} pkg={open ? "budget" : null} onClose={() => setOpen(false)} />
    </>
  );
}
