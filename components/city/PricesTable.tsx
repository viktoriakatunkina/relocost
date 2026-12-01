"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import type { Price, PriceCategory } from "@/lib/types";
import { CATEGORY_LABELS, CATEGORY_ORDER } from "@/lib/prices";
import { formatRub } from "@/lib/cities";
import { CITY_PACKAGES, isUnlocked, useUnlocked } from "@/lib/unlocked";
import { PaymentModal } from "@/components/freemium/PaymentModal";
import { PackageIcon } from "@/components/icons/PackageIcons";

export function PricesTable({
  prices,
  slug,
  updatedDate,
}: {
  prices: Record<PriceCategory, Price[]>;
  slug: string;
  /** Дата обновления данных «DD.MM.YYYY» — та же, что в бейдже источника. */
  updatedDate?: string;
}) {
  const t = useTranslations("pricesTable");
  const unlocked = useUnlocked(slug);
  const budgetUnlocked = isUnlocked(unlocked, "budget");
  const [openModal, setOpenModal] = useState(false);

  const categoriesWithData = CATEGORY_ORDER.filter(
    (c) => prices[c]?.length > 0,
  );
  const [active, setActive] = useState<PriceCategory>(
    categoriesWithData[0] ?? "rent",
  );

  return (
    <>
    <section id="prices" className="scroll-mt-[120px] max-w-6xl mx-auto px-6 pt-14 md:pt-20 overflow-x-hidden">
      <span className="eyebrow">{t("eyebrow")}</span>
      <h2 className="section-title-primary mt-6 mb-3">
        {t("title")}
      </h2>
      <p className="text-brandy/75 text-lg mb-10 max-w-xl text-pretty">
        {t("subtitle")}
      </p>

      <div className="flex gap-2 overflow-x-auto pb-3 mb-6 -mx-6 px-6 md:mx-0 md:px-0">
        {categoriesWithData.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setActive(c)}
            className={`shrink-0 px-4 py-2 rounded-pill border text-sm font-medium transition ${
              active === c
                ? "bg-copper text-pine-tree border-copper shadow-glow"
                : "bg-surface/50 border-cream/10 text-brandy/85 hover:text-cream hover:border-copper/40"
            }`}
          >
            {CATEGORY_LABELS[c]}
          </button>
        ))}
      </div>

      <div className="relative rounded-3xl bg-surface border hairline overflow-hidden">
        {(() => {
          const rows = prices[active] ?? [];
          const FREE_ROWS = 3;
          const freeRows = rows.slice(0, FREE_ROWS);
          const lockedRows = rows.slice(FREE_ROWS);

          return (
            <>
              {/* R-30: открытые строки — семантическая таблица. Сейчас видны
                  первые FREE_ROWS строк категории (а после покупки «budget» —
                  все); платные строки в таблицу НЕ попадают, размытое превью
                  ниже осталось прежним блоком. */}
              <div className="overflow-x-auto">
                <table className="w-full min-w-[320px] text-left border-collapse">
                  <caption className="sr-only">
                    Цены на продукты и услуги: {CATEGORY_LABELS[active]}. Диапазон цен в рублях
                    {updatedDate ? `, данные на ${updatedDate}` : ""}
                  </caption>
                  <thead>
                    <tr className="text-brandy/60 text-xs uppercase tracking-wider border-b hairline">
                      <th scope="col" className="px-5 md:px-7 py-3 font-medium">Позиция</th>
                      <th scope="col" className="px-3 py-3 font-medium text-right whitespace-nowrap">От, ₽</th>
                      <th scope="col" className="px-5 md:px-7 py-3 font-medium text-right whitespace-nowrap">До, ₽</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(budgetUnlocked ? rows : freeRows).map((p, i, arr) => (
                      <tr
                        key={p.id}
                        className={`group hover:bg-cream/[0.03] transition ${
                          i < arr.length - 1 || (lockedRows.length > 0 && !budgetUnlocked) ? "border-b hairline" : ""
                        }`}
                      >
                        <th scope="row" className="px-5 md:px-7 py-4 font-normal text-cream/95">
                          <span className="flex items-center gap-3 min-w-0">
                            <span className="w-1 h-1 rounded-full bg-copper/50 group-hover:bg-copper transition shrink-0" aria-hidden />
                            <span>{p.item_name_ru}</span>
                          </span>
                        </th>
                        <td className="px-3 py-4 text-right tabular-nums whitespace-nowrap text-brandy/70 text-sm">
                          {formatRub(p.price_min)}
                        </td>
                        <td className="px-5 md:px-7 py-4 text-right tabular-nums whitespace-nowrap text-cream font-semibold">
                          {formatRub(p.price_max)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Закрытые строки */}
              {lockedRows.length > 0 && (
                budgetUnlocked ? null : (
                  <div className="relative">
                    {/* Превью заблюренных строк */}
                    <ul className="pointer-events-none select-none" style={{ filter: "blur(4px)" }} aria-hidden>
                      {lockedRows.slice(0, 5).map((p, i) => (
                        <li
                          key={p.id}
                          className={`flex items-center justify-between px-5 md:px-7 py-4 ${
                            i < Math.min(lockedRows.length, 5) - 1 ? "border-b hairline" : ""
                          }`}
                        >
                          <span className="text-cream/95 flex items-center gap-3 min-w-0 flex-1">
                            <span className="w-1 h-1 rounded-full bg-copper/50 shrink-0" aria-hidden />
                            <span className="truncate">{p.item_name_ru}</span>
                          </span>
                          <span className="tabular-nums flex items-baseline gap-1 shrink-0 ml-3 whitespace-nowrap">
                            <span className="text-brandy/70 text-sm">{formatRub(p.price_min)}</span>
                            <span className="text-brandy/75">—</span>
                            <span className="text-cream font-semibold">{formatRub(p.price_max)}</span>
                          </span>
                        </li>
                      ))}
                    </ul>
                    {/* Градиент + кнопка */}
                    <div className="absolute inset-0 bg-gradient-to-t from-surface via-surface/80 to-transparent flex flex-col items-center justify-end pb-5 px-4">
                      <p className="text-brandy/70 text-xs mb-3 text-center">
                        {t("morePositions", { count: lockedRows.length })}
                      </p>
                      {/* data-paywall-cta: тот же маркер, что в Calculator.tsx/
                          MonthlyBudget.tsx/StartupCosts.tsx — без него StickyBar
                          не прятался на мобиле рядом с этой карточкой, и
                          пользователь видел два разных оффера/цены в одном
                          кадре одновременно (найдено аудитом воронки
                          2026-11-20). */}
                      <button
                        type="button"
                        data-paywall-cta
                        onClick={() => setOpenModal(true)}
                        className="inline-flex items-center gap-2 px-6 py-3 rounded-pill bg-copper text-pine-tree font-semibold text-sm hover:bg-brandy transition"
                      >
                        <PackageIcon pkg="budget" size={16} /> {t("getFullCalcCta", { price: CITY_PACKAGES.budget.price })}
                      </button>
                    </div>
                  </div>
                )
              )}
            </>
          );
        })()}
      </div>
    </section>

    <PaymentModal
      slug={slug}
      pkg={openModal ? "budget" : null}
      onClose={() => setOpenModal(false)}
    />
    </>
  );
}
