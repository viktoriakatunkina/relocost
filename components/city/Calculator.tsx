"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import type { Price, PriceCategory } from "@/lib/types";
import { formatRub } from "@/lib/cities";
import { PACKAGES, isUnlocked, useUnlocked } from "@/lib/unlocked";
import { PaymentModal } from "@/components/freemium/PaymentModal";
import { typo } from "@/lib/typography";
import { PackageIcon } from "@/components/icons/PackageIcons";

type Lifestyle = "econom" | "standard" | "comfort";

type CategoryLabels = {
  rent: string;
  rentCenter: string;
  food: string;
  foodStandard: string;
  foodComfort: string;
  transport: string;
  transportStandard: string;
  transportComfort: string;
  utilities: string;
};

function pick<T>(arr: T[], match: (x: T) => boolean): T | undefined {
  return arr.find(match);
}

function lineMinMax(
  prices: Record<PriceCategory, Price[]>,
  lifestyle: Lifestyle,
  labels: CategoryLabels,
) {
  const rent = prices.rent ?? [];
  const food = prices.food ?? [];
  const transport = prices.transport ?? [];
  const utilities = prices.utilities ?? [];

  const okraina = pick(rent, (p) => p.item_name_ru.includes("окраине"));
  const centerOne = pick(rent, (p) =>
    p.item_name_ru.includes("1-комн. квартира в центре"),
  );
  const room = pick(rent, (p) => p.item_name_ru === "Комната");

  const groceries = pick(food, (p) => p.item_name_ru.includes("Продукты"));
  const lunch = pick(food, (p) => p.item_name_ru.includes("Обед в кафе"));
  const dinner = pick(food, (p) =>
    p.item_name_ru.includes("Ужин на двоих"),
  );
  const coffee = pick(food, (p) => p.item_name_ru === "Капучино");

  const monthlyPass = pick(transport, (p) =>
    p.item_name_ru.includes("проездной"),
  );
  const taxi = pick(transport, (p) => p.item_name_ru.includes("Такси"));

  const ghk = pick(utilities, (p) => p.item_name_ru.startsWith("ЖКХ"));
  const internet = pick(utilities, (p) => p.item_name_ru.includes("Домашний"));
  const mobile = pick(utilities, (p) => p.item_name_ru.includes("Мобильная"));

  const sum = (arr: Array<Price | undefined>, take: "min" | "max") =>
    arr.reduce(
      (acc, p) => acc + (p ? (take === "min" ? p.price_min : p.price_max) : 0),
      0,
    );

  let lines: { category: string; label: string; min: number; max: number }[] = [];

  if (lifestyle === "econom") {
    const rentMin = room?.price_min ?? okraina?.price_min ?? 0;
    const rentMax = okraina?.price_min ?? rentMin;
    lines = [
      { category: "rent", label: labels.rent, min: rentMin, max: rentMax },
      {
        category: "food",
        label: labels.food,
        min: groceries?.price_min ?? 0,
        max: groceries?.price_max ?? 0,
      },
      {
        category: "transport",
        label: labels.transport,
        min: monthlyPass?.price_min ?? 0,
        max: monthlyPass?.price_max ?? 0,
      },
      {
        category: "utilities",
        label: labels.utilities,
        min: sum([ghk, internet, mobile], "min"),
        max: sum([ghk, internet, mobile], "max"),
      },
    ];
  } else if (lifestyle === "standard") {
    lines = [
      {
        category: "rent",
        label: labels.rent,
        min: okraina?.price_min ?? 0,
        max: okraina?.price_max ?? 0,
      },
      {
        category: "food",
        label: labels.foodStandard,
        min: (groceries?.price_min ?? 0) + 4 * (lunch?.price_min ?? 0),
        max: (groceries?.price_max ?? 0) + 4 * (lunch?.price_max ?? 0),
      },
      {
        category: "transport",
        label: labels.transportStandard,
        min: (monthlyPass?.price_min ?? 0) + 6 * (taxi?.price_min ?? 0),
        max: (monthlyPass?.price_max ?? 0) + 6 * (taxi?.price_max ?? 0),
      },
      {
        category: "utilities",
        label: labels.utilities,
        min: sum([ghk, internet, mobile], "min"),
        max: sum([ghk, internet, mobile], "max"),
      },
    ];
  } else {
    lines = [
      {
        category: "rent",
        label: labels.rentCenter,
        min: centerOne?.price_min ?? okraina?.price_max ?? 0,
        max: centerOne?.price_max ?? 0,
      },
      {
        category: "food",
        label: labels.foodComfort,
        min:
          (groceries?.price_min ?? 0) +
          8 * (lunch?.price_min ?? 0) +
          4 * (dinner?.price_min ?? 0) +
          8 * (coffee?.price_min ?? 0),
        max:
          (groceries?.price_max ?? 0) +
          8 * (lunch?.price_max ?? 0) +
          4 * (dinner?.price_max ?? 0) +
          8 * (coffee?.price_max ?? 0),
      },
      {
        category: "transport",
        label: labels.transportComfort,
        min: (monthlyPass?.price_min ?? 0) + 20 * (taxi?.price_min ?? 0),
        max: (monthlyPass?.price_max ?? 0) + 20 * (taxi?.price_max ?? 0),
      },
      {
        category: "utilities",
        label: labels.utilities,
        min: sum([ghk, internet, mobile], "max"),
        max: Math.round(sum([ghk, internet, mobile], "max") * 1.2),
      },
    ];
  }

  const totalMin = lines.reduce((a, l) => a + l.min, 0);
  const totalMax = lines.reduce((a, l) => a + l.max, 0);
  return { lines, totalMin, totalMax };
}

export function Calculator({
  slug,
  prices,
  cityName,
  cityIn,
}: {
  slug: string;
  prices: Record<PriceCategory, Price[]>;
  cityName: string;
  /** Предложный падеж с предлогом («в Пекине», «на Бали») — для ru-сообщений. */
  cityIn?: string;
}) {
  const t = useTranslations("calculator");
  const categoryLabels: CategoryLabels = useMemo(
    () => ({
      rent: t("categoryRent"),
      rentCenter: t("categoryRentCenter"),
      food: t("categoryFood"),
      foodStandard: t("categoryFoodStandard"),
      foodComfort: t("categoryFoodComfort"),
      transport: t("categoryTransport"),
      transportStandard: t("categoryTransportStandard"),
      transportComfort: t("categoryTransportComfort"),
      utilities: t("categoryUtilities"),
    }),
    [t],
  );
  const lifestyleOptions: Array<{ id: Lifestyle; label: string; hint: string }> = [
    { id: "econom", label: t("lifestyleEconomLabel"), hint: t("lifestyleEconomHint") },
    { id: "standard", label: t("lifestyleStandardLabel"), hint: t("lifestyleStandardHint") },
    { id: "comfort", label: t("lifestyleComfortLabel"), hint: t("lifestyleComfortHint") },
  ];
  const [lifestyle, setLifestyle] = useState<Lifestyle>("standard");
  const result = useMemo(
    () => lineMinMax(prices, lifestyle, categoryLabels),
    [prices, lifestyle, categoryLabels],
  );
  const unlocked = useUnlocked(slug);
  const opened = isUnlocked(unlocked, "budget");
  const [payOpen, setPayOpen] = useState(false);
  const budget = PACKAGES.budget;

  return (
    <section id="calculator" className="scroll-mt-[120px] max-w-6xl mx-auto px-6 pt-14 md:pt-20">
      <span className="eyebrow">{t("eyebrow")}</span>
      <h2 className="section-title-primary mt-6 mb-3">
        {t("title")}
      </h2>
      <p className="text-brandy/80 text-lg mb-10 max-w-xl text-pretty">
        {typo(t("subtitle", { city: cityName, cityIn: cityIn ?? `в ${cityName}` }))}
      </p>

      <div className="grid md:grid-cols-3 gap-3 mb-8">
        {lifestyleOptions.map((opt) => {
          const active = lifestyle === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => setLifestyle(opt.id)}
              className={`text-left p-5 rounded-2xl border transition ${
                active
                  ? "bg-copper/15 border-copper/60 shadow-glow"
                  : "bg-surface hairline hover:border-copper/30"
              }`}
            >
              <div
                className={`font-serif text-2xl mb-1.5 ${
                  active ? "text-copper" : "text-cream"
                }`}
              >
                {opt.label}
              </div>
              <p className="text-brandy/75 text-sm leading-snug text-pretty">{typo(opt.hint)}</p>
            </button>
          );
        })}
      </div>

      <div className="rounded-3xl bg-surface border hairline p-6 md:p-8 overflow-hidden">
        {/* Построчная разбивка и итоговая сумма блюрятся, если пакет не
            куплен (2026-09-09: показывать точную «Итого» бесплатно убивало
            смысл покупки — тот же расчёт продаётся в пакете). Блюр, а не
            display:none — переключатель Эконом/Стандарт/Комфорт всё равно
            视觉но меняет размытое пятно, калькулятор не выглядит мёртвым. */}
        {/* min-h — карточка-замок центрируется поверх этого блока через
            absolute inset-0; если реальных строк мало (например всего
            1-2 статьи расхода), блок ниже естественной высоты карточки —
            карточка тогда вылезает за его границы и наезжает на «Итого»
            снизу (найдено вживую 2026-09-10). Гарантируем блоку высоту не
            меньше карточки замка. */}
        <div className="relative min-h-[320px] md:min-h-[280px]">
          <ul
            className={`space-y-3 mb-6 ${!opened ? "pointer-events-none select-none" : ""}`}
            style={!opened ? { filter: "blur(6px)" } : undefined}
            aria-hidden={!opened}
          >
            {result.lines.map((l) => (
              <li
                key={l.category}
                className="flex items-center justify-between gap-3 border-b hairline pb-3.5 last:border-0 last:pb-0"
              >
                <span className="text-cream/90 min-w-0 flex-1 text-pretty">{l.label}</span>
                <span className="text-cream tabular-nums whitespace-nowrap shrink-0">
                  <span className="text-brandy/70">{formatRub(l.min)}</span>
                  <span className="text-brandy/75 mx-1.5">—</span>
                  <span className="font-semibold">{formatRub(l.max)}</span>
                </span>
              </li>
            ))}
          </ul>

          {!opened && (
            // data-paywall-cta: см. комментарий в LockedSection.tsx — прячет
            // глобальный StickyBar на мобиле, пока эта карточка в кадре.
            <div data-paywall-cta className="absolute inset-0 flex items-center justify-center px-4">
              <div className="max-w-md w-full bg-surface-elevated/95 backdrop-blur-md border border-copper/30 rounded-3xl p-5 md:p-8 text-center shadow-card">
                <div className="mb-3 flex justify-center text-copper" aria-hidden>
                  <PackageIcon pkg="budget" size={32} />
                </div>
                <h3 className="font-serif text-2xl text-cream mb-3 text-pretty">
                  {typo(t("readyTitle", { city: cityName }))}
                </h3>
                <p className="text-brandy/85 text-sm mb-6 leading-relaxed text-pretty">
                  {typo(t("readyText"))}
                </p>
                <button
                  type="button"
                  onClick={() => setPayOpen(true)}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-pill bg-copper text-pine-tree font-semibold transition hover:bg-brandy hover:shadow-glow"
                >
                  {t("getCalcCta", { pkg: budget.short, price: budget.price })}
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="pt-6 border-t hairline flex flex-col md:flex-row md:items-end md:justify-between gap-4">
          <div>
            <p className="text-copper text-xs uppercase tracking-[0.18em] mb-2 font-medium">
              {t("totalLabel")}
            </p>
            <p
              className="font-serif text-3xl md:text-5xl text-cream tabular-nums"
              style={!opened ? { filter: "blur(6px)" } : undefined}
              aria-hidden={!opened}
            >
              {formatRub(result.totalMin)} – {formatRub(result.totalMax)}
            </p>
            {!opened && (
              <button
                type="button"
                onClick={() => setPayOpen(true)}
                className="mt-2 text-copper text-sm font-medium underline underline-offset-2 hover:text-brandy transition"
              >
                {t("getCalcCta", { pkg: budget.short, price: budget.price })}
              </button>
            )}
          </div>
          <p className="text-brandy/70 text-sm md:text-right md:max-w-xs text-pretty">
            {typo(t("footnote", { pkg: budget.label }))}
          </p>
        </div>
      </div>

      <PaymentModal
        slug={slug}
        pkg={payOpen ? "budget" : null}
        onClose={() => setPayOpen(false)}
        cityName={cityName}
      />
    </section>
  );
}
