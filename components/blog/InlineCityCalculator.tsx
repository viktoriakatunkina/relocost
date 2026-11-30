"use client";

import { useMemo, useState } from "react";
import { Link } from "@/i18n/navigation";
import type { Price, PriceCategory } from "@/lib/types";
import { formatRub } from "@/lib/cities";
import { budgetRangeForHousehold } from "@/lib/budget-breakdown";
import { HOUSEHOLD_PRESETS, type HouseholdPresetKey } from "@/lib/household";
import { CITY_PACKAGES } from "@/lib/packages";
import { PackageIcon } from "@/components/icons/PackageIcons";

// Компактный калькулятор, встраиваемый ПРЯМО В ТЕЛО статьи блога — не ссылка
// на отдельную страницу, а сам расчёт на месте. Источник задачи: 2026-11-16,
// два независимых аудита (SEO + маркетинг, 60 дней Метрики) совпали в том,
// что страницы /city/* конвертят в клик по пакету в 12-25 раз лучше блога
// (5.8-9.8% CTR против 0.38-0.47%), а текстовые inline-CTA (ArticleInlineCTA)
// момент интента не удерживают — читатель должен решить кликнуть ДО того,
// как увидит хоть одну цифру. Здесь цифра уже есть на месте, затем CTA.
//
// Встраивается через маркер в content_md — см. markdownComponents (pre) в
// app/[locale]/blog/[slug]/page.tsx:
//
//   ```calc
//   city: almaty
//   ```
//
// Строка "city: <slug>" — только человекочитаемая аннотация для редактора
// markdown (видно в диффе, к какому городу привязан виджет); фактические
// данные (city/prices) резолвит сама страница статьи (та же логика, что уже
// используется для ArticleInlineCTA/BlogReportCTA — реальная привязка
// city_id в приоритете, иначе страна/заголовок), а не парсинг этой строки.
//
// Берёт готовый `prices` того же города, что уже загружен на странице (для
// city_id-привязанных статей — без единого лишнего запроса к Supabase;
// фолбэк на представителя страны/заголовка — см. page.tsx), пересчёт под
// состав домохозяйства — чистая функция budgetRangeForHousehold (тот же
// household-движок, что и у MonthlyBudget.tsx на странице города, не
// дублируем формулу).
export function InlineCityCalculator({
  citySlug,
  cityName,
  prices,
}: {
  citySlug: string;
  cityName: string;
  prices: Record<PriceCategory, Price[]>;
}) {
  const [preset, setPreset] = useState<HouseholdPresetKey>("solo");
  const activePreset =
    HOUSEHOLD_PRESETS.find((p) => p.key === preset) ?? HOUSEHOLD_PRESETS[0];

  const range = useMemo(
    () => budgetRangeForHousehold(prices, activePreset.household),
    [prices, activePreset.household],
  );

  // Данных по городу недостаточно (нет аренды/продуктов в prices) — не
  // показываем пустой/нулевой виджет, тихо выходим. Страница уже не должна
  // доходить сюда в этом случае (page.tsx проверяет prices перед рендером),
  // но проверка остаётся и здесь — вторая линия защиты от показа нулей.
  if (!range) return null;

  const budgetPkg = CITY_PACKAGES.budget;

  return (
    <div className="not-prose my-8 rounded-2xl border border-copper/30 bg-surface-elevated/70 p-5 md:p-6">
      <div className="flex items-center gap-2 mb-4">
        <span className="text-copper" aria-hidden>
          <PackageIcon pkg="budget" size={18} />
        </span>
        <p className="text-brandy/70 text-xs uppercase tracking-[0.14em] font-medium">
          Калькулятор · {cityName}
        </p>
      </div>

      {/* Состав: 1 человек / Пара / Семья — минимум вводных, т.к. город уже
          зафиксирован темой статьи (в отличие от полного /city/[slug], где
          есть выбор города). */}
      <div
        role="tablist"
        aria-label="Состав домохозяйства"
        className="inline-flex flex-wrap gap-1 rounded-pill bg-cream/5 border hairline p-1 mb-4"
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
              className={`px-3.5 py-2 rounded-pill text-sm font-medium transition min-h-[36px] ${
                active
                  ? "bg-copper text-pine-tree shadow-card"
                  : "text-brandy hover:text-cream"
              }`}
            >
              {p.label}
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-serif text-2xl md:text-3xl text-cream tabular-nums leading-none">
            {formatRub(range.minTotal)} – {formatRub(range.maxTotal)}
          </p>
          <p className="text-brandy/65 text-xs mt-1.5">
            Минимум на месяц · {activePreset.short}, без кафе и развлечений
          </p>
        </div>
        <Link
          href={`/city/${citySlug}#calculator`}
          className="shrink-0 inline-flex items-center gap-1.5 px-4 py-2.5 rounded-pill bg-copper text-pine-tree font-semibold text-sm hover:bg-pale-copper hover:shadow-glow transition whitespace-nowrap"
        >
          Точный бюджет — {budgetPkg.price} ₽
          <span aria-hidden>→</span>
        </Link>
      </div>
    </div>
  );
}
