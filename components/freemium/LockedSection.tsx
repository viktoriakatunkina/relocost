"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { CITY_PACKAGES, type CityPackageType } from "@/lib/unlocked";
import { PaymentModal } from "./PaymentModal";
import { PurchaseCount } from "@/components/PurchaseCount";
import { PackageIcon } from "@/components/icons/PackageIcons";

export function LockedSection({
  slug,
  pkg,
  hint,
  purchaseCount,
  onOpen,
  children,
  hideUnderlay = false,
  cityName,
  context,
}: {
  slug: string;
  pkg: CityPackageType;
  hint?: string;
  /** Сколько человек уже купили этот пакет — соцдоказательство у CTA.
   *  Не передан/0 — просто не рендерится. */
  purchaseCount?: number;
  /** Доп. коллбэк при клике «Открыть за N ₽» — например, своя цель Метрики
   *  для конкретного места использования (PaymentModal уже шлёт общий
   *  "package_click" сам, это для контекстных целей поверх него). */
  onOpen?: () => void;
  children: React.ReactNode;
  /** 2026-11-18 (аудит вёрстки, п.9): по умолчанию контент под оверлеем
   *  виден, но размыт (`filter: blur`) — сознательный приём «дать
   *  почувствовать нехватку данных», используется почти везде. На узких по
   *  высоте карточках (EarnEquivalent.tsx — короткая заблюренная сумма под
   *  оверлеем-карточкой с иконкой+заголовком+подсказкой+кнопкой, которая
   *  заведомо выше самой суммы) из-под оверлея по бокам торчал обрезанный
   *  текст. true — контент полностью скрыт (`invisible`, но место под него
   *  сохраняется — высота блока не меняется), а не просто размыт. Включать
   *  точечно только там, где реально воспроизводится этот баг, не по
   *  умолчанию — иначе теряется сам приём "видно, но размыто" почти везде
   *  на сайте. */
  hideUnderlay?: boolean;
  /** Название города — для заголовка окна оплаты («Лучшие места: Тбилиси»). */
  cityName?: string;
  /** "trip": замок маршрутов. Главная кнопка открывает именно «Места» за их
   *  цену (та же, что в тексте замка), а не «Все включено» — аудит 2026-11-30:
   *  текст обещал «79 ₽», кнопка просила 129 ₽ (расхождение цены). */
  context?: "trip";
}) {
  const t = useTranslations("lockedSection");
  const [openPkg, setOpenPkg] = useState<CityPackageType | null>(null);
  const meta = CITY_PACKAGES[pkg];
  const bundle = CITY_PACKAGES.bundle;

  // 2026-09-14: «Места» почти никогда не покупают отдельно (см. комментарий
  // в StickyBar.tsx — 5 из 7 оплат за всё время это «Расходы», «Места» —
  // почти никогда). Поэтому здесь, где замок стоит именно на пакете
  // "places" (BestPlaces, RouteTimeline), первичная кнопка ведёт на Bundle
  // — он всё равно открывает те же места, только + разбивка расходов.
  // Разовая покупка одних мест остаётся доступна отдельной ссылкой пониже,
  // просто не как основной CTA.
  const isTrip = context === "trip";
  const upsellBundle = !isTrip && pkg !== "bundle" && pkg === "places";
  const primaryPkg: CityPackageType = upsellBundle ? "bundle" : pkg;
  const primaryMeta = CITY_PACKAGES[primaryPkg];
  const extra = bundle.price - meta.price;

  return (
    <>
      <div className="relative">
        <div
          aria-hidden
          style={hideUnderlay ? undefined : { filter: "blur(6px)" }}
          className={`pointer-events-none select-none ${hideUnderlay ? "invisible" : ""}`}
        >
          {children}
        </div>

        {/* data-paywall-cta: маркер для StickyBar.tsx — на мобиле глобальный
            sticky-бар прячется, пока эта карточка (свой «Получить/Открыть за
            N ₽») уже видна в кадре, чтобы не показывать два одинаковых CTA
            одновременно (продуктовый аудит 2026-11-16). См. такой же маркер
            в Calculator.tsx/MonthlyBudget.tsx/StartupCosts.tsx.
            2026-11-18 (аудит вёрстки, п.9): карточка `max-w-md` центрируется
            и на широких блоках уже самого размытого содержимого — слева и
            справа из-под неё торчал обрезанный заблюренный текст. Добавлена
            полупрозрачная подложка на весь inset-0 (не только на саму
            карточку) — она приглушает всё, что не попадает под карточку по
            ширине/высоте, не трогая сам приём «видно, но размыто» внутри
            карточки (кроме hideUnderlay=true — там контент и так скрыт
            полностью, подложка просто не нужна визуально, но не мешает). */}
        <div
          data-paywall-cta
          className="absolute inset-0 flex items-center justify-center px-4 bg-pine-tree/55"
        >
          <div className="max-w-md w-full bg-surface-elevated/95 backdrop-blur-md border border-copper/25 rounded-3xl p-6 md:p-7 text-center shadow-2xl">
            <div className="mb-3 flex justify-center text-copper" aria-hidden>
              <PackageIcon pkg={pkg} size={32} />
            </div>
            <h3 className="font-serif text-xl text-cream mb-2">
              {meta.label}
            </h3>
            {hint && (
              <p className="text-brandy/80 text-sm mb-5 leading-relaxed">
                {hint}
              </p>
            )}
            <button
              type="button"
              onClick={() => {
                onOpen?.();
                setOpenPkg(primaryPkg);
              }}
              className="inline-block px-6 py-3 rounded-pill bg-copper text-pine-tree font-semibold transition hover:bg-brandy"
            >
              {isTrip
                ? t("openRoutesCta", { price: primaryMeta.price })
                : t("getCalcCta", { pkg: primaryMeta.short, price: primaryMeta.price })}
            </button>
            {isTrip && (
              <p className="mt-2 text-brandy/50 text-xs leading-snug">
                <button
                  type="button"
                  onClick={() => {
                    onOpen?.();
                    setOpenPkg("bundle");
                  }}
                  className="underline underline-offset-2 hover:text-brandy transition"
                >
                  {t("tripUpsell", { price: bundle.price })}
                </button>
              </p>
            )}
            {upsellBundle && extra > 0 && (
              <p className="mt-2 text-brandy/50 text-xs leading-snug">
                {t("upsellExtra", { extra })} ·{" "}
                <button
                  type="button"
                  onClick={() => {
                    onOpen?.();
                    setOpenPkg(pkg);
                  }}
                  className="underline underline-offset-2 hover:text-brandy transition"
                >
                  {t("placesOnly", { price: meta.price })}
                </button>
              </p>
            )}
            <PurchaseCount count={purchaseCount ?? 0} />
          </div>
        </div>
      </div>

      <PaymentModal
        slug={slug}
        pkg={openPkg}
        onClose={() => setOpenPkg(null)}
        cityName={cityName}
        source={isTrip ? "locked_trip" : "locked_section"}
      />
    </>
  );
}
