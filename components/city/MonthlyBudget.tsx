"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import type { Price, PriceCategory } from "@/lib/types";
import { applyHousehold, budgetBreakdown } from "@/lib/budget-breakdown";
import { formatRub } from "@/lib/cities";
import { CountUp } from "@/components/CountUp";
import { typo } from "@/lib/typography";
import {
  HOUSEHOLD_PRESETS,
  type HouseholdPresetKey,
} from "@/lib/household";
import { CITY_PACKAGES, isUnlocked, useUnlocked } from "@/lib/unlocked";
import { PaymentModal } from "@/components/freemium/PaymentModal";
import { PurchaseCount } from "@/components/PurchaseCount";
import { PackageIcon } from "@/components/icons/PackageIcons";

// Цвета сегментов бюджета — в теплой палитре сайта, но различимые между собой.
const SLICE_COLOR: Record<string, string> = {
  rent: "bg-copper",
  food: "bg-emerald-400",
  transport: "bg-amber-400",
  utilities: "bg-dingley",
};

// Визуальный блок «Сколько нужно на месяц»: бесплатная выжимка экономичного
// бюджета (в отличие от freemium-калькулятора) с анимированной суммой и
// растущими долевыми барами. Считается из тех же цен, что уже на странице.
export function MonthlyBudget({
  prices,
  cityName,
  cityIn,
  slug,
  purchaseCount,
  costIndex,
  updatedDate,
}: {
  prices: Record<PriceCategory, Price[]>;
  cityName: string;
  /** Предложный падеж с предлогом («в Пекине», «на Бали») — для ru-сообщений. */
  cityIn?: string;
  slug: string;
  purchaseCount?: number;
  /** Индекс стоимости жизни «Москва = 100» (уже посчитан на странице через
   *  lib/moscow-baseline.ts) — выводим рядом с заголовком блока, ВНЕ
   *  заблюренной зоны с суммой (см. комментарий 2026-09-14 ниже про блюр). */
  costIndex?: number | null;
  /** Дата обновления данных «DD.MM.YYYY» — та же, что в бейдже источника. */
  updatedDate?: string;
}) {
  const t = useTranslations("monthlyBudget");
  const unlocked = useUnlocked(slug);
  const budgetUnlocked = isUnlocked(unlocked, "budget");
  const budgetPkg = CITY_PACKAGES.budget;
  const [openModal, setOpenModal] = useState(false);

  const base = budgetBreakdown(prices);
  const ref = useRef<HTMLDivElement | null>(null);
  const [inView, setInView] = useState(false);
  // Выбранный состав домохозяйства (по умолчанию — 1 человек, как раньше).
  const [preset, setPreset] = useState<HouseholdPresetKey>("solo");

  // Пересчет бюджета под состав — поверх уже посчитанного «на одного».
  const activePreset =
    HOUSEHOLD_PRESETS.find((p) => p.key === preset) ?? HOUSEHOLD_PRESETS[0];
  const data = useMemo(
    () => (base ? applyHousehold(base, activePreset.household) : null),
    [base, activePreset.household],
  );

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const reduce = window.matchMedia?.(
      "(prefers-reduced-motion: reduce)",
    ).matches;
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
      { threshold: 0.25 },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  if (!data) return null;
  const { total, slices } = data;

  return (
  <>
    <section className="max-w-4xl mx-auto px-6 pt-14 md:pt-20 overflow-x-hidden">
      <span className="eyebrow">{t("eyebrow")}</span>
      <h2 className="section-title-primary mt-6 mb-3">
        {t("title")}
      </h2>
      <p className="text-brandy/80 text-lg mb-8 max-w-2xl text-pretty">
        {typo(t("subtitle", { city: cityName, cityIn: cityIn ?? `в ${cityName}` }))}
      </p>

      {/* Сегмент-переключатель состава: 1 человек · Пара · Семья с ребенком */}
      <div
        role="tablist"
        aria-label={t("householdAriaLabel")}
        className="inline-flex flex-wrap gap-1.5 rounded-pill bg-cream/5 border hairline p-1.5 mb-10"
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
              className={`px-4 py-2 rounded-pill text-sm font-medium transition min-h-[44px] sm:min-h-0 ${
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

      <div
        ref={ref}
        className="relative rounded-3xl bg-surface border hairline p-6 md:p-9 overflow-hidden"
      >
        {/* мягкое теплое свечение в углу */}
        <div
          className="orb w-72 h-72 -top-24 -right-16 opacity-50"
          style={{ background: "rgba(232,155,110,0.20)" }}
          aria-hidden
        />

        <div className="relative">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 mb-2">
            <p className="text-copper text-xs uppercase tracking-[0.18em] font-medium">
              {t("budgetFromLabel")} · {activePreset.label}
            </p>
            {/* Индекс «Москва = 100» — та же цифра, что в бейдже для блогеров
                (lib/moscow-baseline.ts), только выведена прямо на странице.
                Вне блюра сознательно: это открытый ориентир «дороже/дешевле
                Москвы», а не точная сумма бюджета. */}
            {costIndex != null && (
              <span
                className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-pill bg-cream/8 border hairline text-brandy/85 text-[11px] font-medium normal-case tracking-normal"
                title={t("indexTooltip")}
              >
                {t("indexLabel", { index: costIndex })}
                <span className="text-brandy/50">· {t("indexMoscowSuffix")}</span>
              </span>
            )}
          </div>
          {/* 2026-09-09: заблюрено. Решение от 2026-09-01 (открыть
              итог, т.к. Calculator.tsx рядом всё равно показывал похожую
              сумму бесплатно) само устарело: сегодня Calculator.tsx тоже
              заблюрен (та же проблема — «зачем платить, если цифра и так
              видна»), так что открывать её здесь больше не от чего
              защищать. Платный триггер — весь блок с цифрами.
              2026-09-14: продуктовый аудит воронки предлагал разблюрить —
              решение сознательно отклонено, блюр остаётся. */}
          {/* 2026-11-18 (аудит вёрстки, п.4): было `relative inline-block` —
              ширина обёртки равнялась ширине заблюренной суммы (~120px), а
              кнопка через `inset-0` растягивалась именно на эту узкую
              ширину и центрированный текст вылезал за карточку. Обёртка
              теперь блочная на всю ширину, кнопка центрируется в ней сама
              (mx-auto + w-fit), а не растягивается на размер суммы. */}
          <div className="relative block w-full min-h-[44px]">
            <p
              className="font-serif text-4xl md:text-6xl text-cream tabular-nums leading-none"
              style={!budgetUnlocked ? { filter: "blur(8px)" } : undefined}
              aria-hidden={!budgetUnlocked}
            >
              <CountUp
                key={preset}
                value={total}
                format={(n) => formatRub(Math.round(n))}
              />
            </p>
            {!budgetUnlocked && (
              // data-paywall-cta: см. комментарий в LockedSection.tsx —
              // прячет глобальный StickyBar на мобиле, пока эта кнопка в кадре.
              <button
                type="button"
                data-paywall-cta
                onClick={() => setOpenModal(true)}
                className="absolute inset-x-0 top-1/2 -translate-y-1/2 mx-auto w-fit max-w-full flex items-center justify-center"
                aria-label={t("openCalcAria", { pkg: budgetPkg.label, price: budgetPkg.price })}
              >
                <span className="bg-surface-elevated/95 backdrop-blur-md border border-copper/30 rounded-2xl px-5 py-2.5 text-copper text-sm font-semibold whitespace-normal text-center hover:bg-brandy hover:text-pine-tree transition">
                  {t("getCalcCta", { pkg: budgetPkg.short, price: budgetPkg.price })}
                </span>
              </button>
            )}
          </div>
          {!budgetUnlocked && <PurchaseCount count={purchaseCount ?? 0} />}

          {/* единый долевой бар — сегменты «вырастают» по ширине при появлении */}
          <div className="mt-7 flex h-3.5 w-full overflow-hidden rounded-pill bg-cream/5">
            {slices.map((s, i) => (
              <div
                key={s.key}
                className={`h-full ${SLICE_COLOR[s.key]} ${
                  i > 0 ? "border-l-2 border-surface" : ""
                } transition-[width] duration-[900ms] ease-out`}
                style={{
                  width: inView ? `${(s.pct * 100).toFixed(1)}%` : "0%",
                  transitionDelay: `${i * 120}ms`,
                }}
                aria-hidden
              />
            ))}
          </div>

          {/* строки категорий: все под замком — 2026-09-09, раньше первые 2
              (аренда/еда) были открыты бесплатно с точными суммами и
              процентами, что обесценивало платную разбивку.
              2026-09-16: по фидбеку Вики (юзабилити-тест /match и пейволла)
              открыта 1 строка («Аренда» — самая тяжелая и понятная статья,
              сама по себе не дает полной картины расходов) с реальной суммой
              и %, остальные — заперты по отдельности (иконка 🔒 + название
              категории видно, сумма скрыта) вместо общего блюр-блока на все
              строки сразу. Цель — дать почувствовать нехватку данных «в
              процессе», а не пугать сплошным блюром (аналогия с авто.ру,
              которой поделилась Вика: часть инфы открыта, важное — за
              деньги). Итоговая сумма (total) выше по-прежнему заблюрена —
              решение от 2026-09-14 здесь не пересматривается. */}
          {(() => {
            const FREE_ROWS = 1;
            const freeSlices = slices.slice(0, FREE_ROWS);
            const lockedSlices = slices.slice(FREE_ROWS);

            // R-30: открытые строки — строки семантической <table> (category |
            // сумма | доля). Платные строки в таблицу не попадают: до покупки
            // они остаются прежними кнопками-замками без сумм.
            const renderSlice = (s: typeof slices[0], i: number) => (
              <tr key={s.key} className="border-b border-dingley/20 last:border-0">
                <th scope="row" className="py-3 pr-3 font-normal align-top text-cream/90">
                  <span className="flex items-center gap-2.5">
                    <span aria-hidden className="text-lg leading-none">
                      {s.icon}
                    </span>
                    {s.label}
                  </span>
                  <span className="mt-2 block h-2.5 w-full rounded-full bg-cream/8 overflow-hidden" aria-hidden>
                    <span
                      className={`block h-full rounded-full ${SLICE_COLOR[s.key]} transition-[width] duration-[1000ms] ease-out`}
                      style={{
                        width: inView ? `${(s.pct * 100).toFixed(1)}%` : "0%",
                        transitionDelay: `${i * 120 + 150}ms`,
                      }}
                    />
                  </span>
                </th>
                <td className="py-3 px-3 align-top text-right tabular-nums whitespace-nowrap text-cream font-semibold">
                  {formatRub(s.amount)}
                </td>
                <td className="py-3 pl-3 align-top text-right tabular-nums whitespace-nowrap text-brandy/75 text-sm">
                  {Math.round(s.pct * 100)}%
                </td>
              </tr>
            );

            const tableSlices = budgetUnlocked ? slices : freeSlices;

            return (
              <div className="mt-8">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[320px] text-left border-collapse">
                    <caption className="sr-only">
                      Бюджет на месяц: {cityName}, {activePreset.label}. Суммы в рублях в месяц
                      {updatedDate ? `, данные на ${updatedDate}` : ""}
                    </caption>
                    <thead>
                      <tr className="text-brandy/60 text-xs uppercase tracking-wider border-b hairline">
                        <th scope="col" className="py-2 pr-3 font-medium">Категория</th>
                        <th scope="col" className="py-2 px-3 font-medium text-right whitespace-nowrap">В месяц, ₽</th>
                        <th scope="col" className="py-2 pl-3 font-medium text-right whitespace-nowrap">Доля</th>
                      </tr>
                    </thead>
                    <tbody>{tableSlices.map((s, i) => renderSlice(s, i))}</tbody>
                  </table>
                </div>
                {lockedSlices.length > 0 && !budgetUnlocked && (
                    <div className="mt-5 flex flex-col gap-2">
                      {/* заперта каждая строка по отдельности: категория
                          видна, сумма и % — нет. Дает больше «интереса
                          купить», чем один общий блюр-блок на весь список. */}
                      {lockedSlices.map((s) => (
                        <button
                          key={s.key}
                          type="button"
                          onClick={() => setOpenModal(true)}
                          className="flex items-center justify-between gap-3 rounded-xl border border-copper/15 bg-copper/[0.04] px-3.5 py-3 text-left hover:border-copper/30 hover:bg-copper/[0.07] transition"
                        >
                          <span className="flex items-center gap-2.5 text-brandy/55 text-sm">
                            <span aria-hidden className="text-lg leading-none opacity-60">
                              {s.icon}
                            </span>
                            {s.label}
                          </span>
                          <span className="flex items-center gap-1.5 text-copper text-xs font-medium shrink-0">
                            <span aria-hidden>🔒</span>
                            <span className="hidden sm:inline">{t("buyFullListDesktop")}</span>
                            {/* Мобиль (67% трафика, см. комментарий в PaymentModal.tsx):
                                раньше тут был голый "Купить" без пояснения — тап по
                                замку у ОДНОЙ категории ("Продукты") открывал модалку
                                с офером на ВЕСЬ пакет бюджета, а не только эту строку.
                                Несовпадение ожидания ("плачу за эту строку" vs "плачу
                                за весь список") — находка аудита воронки 2026-11-20,
                                кандидат в причины отказа внутри модалки. "В пакете"
                                сразу сообщает, что это часть большего набора. */}
                            <span className="sm:hidden">{t("buyFullListMobile")}</span>
                          </span>
                        </button>
                      ))}

                      {/* единая карточка с ценой и гарантией — под запертыми строками */}
                      <div className="mt-3 bg-surface-elevated/80 border border-copper/25 rounded-2xl px-5 py-4 text-center">
                        <p className="text-cream font-serif text-lg mb-1 flex items-center justify-center gap-1.5">
                          <PackageIcon pkg="budget" size={18} /> {t("detailedBreakdownTitle")}
                        </p>
                        <p className="text-brandy/75 text-sm mb-3 leading-snug">
                          {t("detailedBreakdownText", { pkg: budgetPkg.label })}
                        </p>
                        {/* data-paywall-cta: см. комментарий у первой кнопки выше
                            — без этого атрибута StickyBar на мобиле не считал эту
                            карточку «пейвол-кнопкой в кадре» и показывал себя
                            рядом: пользователь видел одновременно «Получить мой
                            расчет» тут и «Все включено» в sticky bar внизу экрана
                            (два разных предложения/цены в одном кадре —
                            найдено аудитом воронки 2026-11-20). */}
                        <button
                          type="button"
                          data-paywall-cta
                          onClick={() => setOpenModal(true)}
                          className="inline-block px-5 py-2.5 rounded-pill bg-copper text-pine-tree font-semibold text-sm hover:bg-brandy transition"
                        >
                          {t("getCalcCta", { pkg: budgetPkg.short, price: budgetPkg.price })}
                        </button>
                        <PurchaseCount count={purchaseCount ?? 0} />
                      </div>
                    </div>
                )}
              </div>
            );
          })()}

          <p className="mt-8 pt-6 border-t hairline text-brandy/65 text-sm text-pretty">
            {typo(t("footnote", { preset: activePreset.label.toLowerCase() }))}
          </p>
        </div>
      </div>
    </section>

    <PaymentModal
      slug={slug}
      pkg={openModal ? "budget" : null}
      onClose={() => setOpenModal(false)}
      cityName={cityName}
    />
  </>
  );
}
