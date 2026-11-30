"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useLocale } from "next-intl";
import { Link } from "@/i18n/navigation";
import {
  COUNTRY_PACKAGES,
  COUNTRY_PACKAGE_DESCRIPTIONS,
  addCountryUnlocked,
  markCheckoutStarted,
  savePurchaseEmail,
  setPendingPayment,
  type CountryPackageType,
} from "@/lib/unlocked";
import { reachGoal } from "@/lib/metrika";
import { PackageIcon } from "@/components/icons/PackageIcons";

const PACKAGE_BULLETS: Record<CountryPackageType, string[]> = {
  country_cities: [
    "Список лучших городов страны по ключевым критериям",
    "Сравнение бюджета, климата и сложности переезда",
    "Основные факторы для выбора направления",
  ],
  country_overview: [
    "Особенности жизни в стране для переехавших",
    "Практические советы и лучшие места",
    "Актуально на 2026 год",
  ],
};

export function CountryPaymentModal({
  slug,
  pkg,
  onClose,
  countryName,
}: {
  slug: string;
  pkg: CountryPackageType | null;
  onClose: () => void;
  /** Название страны для саммари заказа перед оплатой — необязательно, см.
   *  тот же параметр в PaymentModal.tsx. */
  countryName?: string;
}) {
  const locale = useLocale();
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!pkg) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [pkg, onClose]);

  // Цель Метрики "Клик по кнопке покупки пакета" — единая точка на все
  // кнопки покупки пакетов страны (см. тот же паттерн в PaymentModal.tsx).
  useEffect(() => {
    if (pkg)
      reachGoal("package_click", {
        pkg,
        path: typeof window !== "undefined" ? window.location.pathname : "",
        source: "country",
      });
  }, [pkg]);

  if (!pkg) return null;
  const meta = COUNTRY_PACKAGES[pkg];
  const bullets = PACKAGE_BULLETS[pkg];

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email || !email.includes("@")) {
      setError("Укажите email — по нему восстановите доступ на другом устройстве.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/payment/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug, pkg, email, locale, kind: "country" }),
      });
      const data = await res.json();

      if (!res.ok) {
        // Цель "checkout_error" — см. тот же комментарий в PaymentModal.tsx.
        reachGoal("checkout_error", { reason: `http_${res.status}` });
        setError(data?.error || "Не удалось создать платеж. Попробуйте еще раз.");
        setSubmitting(false);
        return;
      }

      if (data?.demo) {
        addCountryUnlocked(slug, pkg!);
        setSubmitting(false);
        onClose();
        alert(
          `Оплата ЮKassa скоро будет подключена. Сейчас «${meta.label}» открыт для демонстрации.`,
        );
        return;
      }

      if (data?.confirmation_url) {
        savePurchaseEmail(email);
        markCheckoutStarted(slug, pkg!);
        if (data?.payment_id) {
          setPendingPayment({ payment_id: data.payment_id, slug, pkg: pkg! });
        }
        // Цель "checkout_submitted" — см. тот же комментарий в PaymentModal.tsx.
        reachGoal("checkout_submitted");
        window.location.href = data.confirmation_url;
        return;
      }

      reachGoal("checkout_error", { reason: "no_confirmation_url" });
      setError("ЮKassa не вернула ссылку на оплату. Попробуйте еще раз.");
      setSubmitting(false);
    } catch {
      reachGoal("checkout_error", { reason: "network" });
      setError("Сеть недоступна. Проверьте подключение и попробуйте еще раз.");
      setSubmitting(false);
    }
  }

  // ВАЖНО: модалку рендерим порталом в document.body.
  //
  // Баг, найденный боем на проде 2026-09-09 (mobile, iPhone 12): клик по
  // «📊 Открыть все цены — 49 ₽» в таблице цен НЕ показывал ничего. Замер в
  // браузере: заголовок модалки y = -608, поле email y = -203, кнопка
  // «Оплатить» y = -89 — вся модалка целиком ВЫШЕ вьюпорта.
  //
  // Причина: PricesTable, Calculator и BestPlaces обёрнуты в <Reveal>, а он
  // вешает класс .fade-up с `animation: fadeUp ... both`. Анимация трансформа
  // создаёт containing block для position:fixed потомков — и `fixed inset-0`
  // считается уже не от вьюпорта, а от обёртки Reveal, которая находится
  // высоко над экраном. Плюс тот же стековый контекст роняет z-50 модалки
  // ниже корневых fixed-элементов (шапка, якорная навигация, StickyBar).
  //
  // Портал в body выносит модалку из-под любых Reveal/transform-обёрток —
  // и чинит сразу все точки вызова (StickyBar, LockedSection, Calculator,
  // MonthlyBudget, PricesTable, RouteTimeline).
  // Раскладка — как в PaymentModal.tsx (см. подробный комментарий там про
  // регресс 2026-09-23): шапка + описание + футер — единый прокручиваемый
  // контейнер, а не отдельный нескроллящийся футер. На компактных экранах
  // (SE-класс, 375×667, особенно с открытой клавиатурой) кнопка «Оплатить»
  // иначе могла уехать за пределы экрана и не доскроллиться.
  if (!mounted) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center sm:p-4 bg-pine-tree/80 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md max-h-[100dvh] sm:max-h-[85vh] overflow-y-auto overflow-x-hidden overscroll-contain rounded-t-3xl sm:rounded-2xl bg-surface-elevated border-cream/15 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 px-5 pt-5 pb-3 md:px-8 md:pt-7">
          <div>
            <div className="flex items-center gap-2 text-copper uppercase text-xs tracking-wider mb-1.5">
              <PackageIcon pkg={pkg} size={14} />
              <span>Материал о стране</span>
            </div>
            <h3 className="font-serif text-xl md:text-2xl text-cream leading-tight">
              {meta.label}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-brandy/60 hover:text-cream text-3xl leading-none -mt-1 p-1"
            aria-label="Закрыть"
          >
            ×
          </button>
        </div>

        <div className="px-5 md:px-8 pb-2">
          <p className="text-brandy/80 mb-4 leading-relaxed text-sm md:text-base">
            {COUNTRY_PACKAGE_DESCRIPTIONS[pkg]}
          </p>

          <div className="rounded-xl bg-pine-tree/40 border border-cream/8 px-4 py-3.5 space-y-1.5">
            <p className="text-brandy/60 text-xs uppercase tracking-wider mb-2">
              Что Вы получите
            </p>
            {bullets.map((b) => (
              <p key={b} className="text-brandy/90 text-sm leading-snug flex gap-2">
                <span className="text-copper shrink-0" aria-hidden>
                  •
                </span>
                {b}
              </p>
            ))}
          </div>

          <div className="mt-3 space-y-1.5">
            <p className="text-brandy/70 text-xs leading-snug flex gap-2">
              <span className="text-copper shrink-0" aria-hidden>✓</span>
              Разовый платеж без подписки — доступ к материалу остается у Вас
            </p>
          </div>
        </div>

        {/* Футер — часть общего прокручиваемого контейнера, см. комментарий
            выше и PaymentModal.tsx. */}
        <form
          onSubmit={onSubmit}
          className="border-t border-cream/10 px-5 md:px-8 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] space-y-3"
        >
          {/* Саммари заказа перед оплатой — компактная строка, см. PaymentModal.tsx. */}
          <div className="flex items-center justify-between gap-3 rounded-xl border border-copper/25 bg-pine-tree/40 px-4 py-2.5">
            <p className="min-w-0 flex items-center gap-1.5 text-cream text-sm font-semibold leading-snug">
              <PackageIcon pkg={pkg} size={16} />
              <span className="truncate">
                {meta.label}
                {countryName ? ` — ${countryName}` : ""}
              </span>
            </p>
            <p className="shrink-0 text-copper text-sm font-bold">{meta.price} ₽</p>
          </div>
          <label className="block">
            <span className="block text-brandy/70 text-sm mb-2">
              Email <span className="text-copper">*</span>
              <span className="text-brandy/50 ml-1 text-xs">
                — по нему восстановите доступ на другом устройстве
              </span>
            </span>
            <input
              type="email"
              inputMode="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
              className="w-full px-4 py-3 rounded-pill bg-pine-tree/60 border border-cream/10 text-cream placeholder-brandy/75 focus:border-copper focus:outline-none"
            />
          </label>
          {error && (
            <p className="text-pale-copper text-sm bg-pale-copper/10 border border-pale-copper/20 rounded-xl px-4 py-2.5">
              {error}
            </p>
          )}
          <button
            type="submit"
            disabled={submitting}
            className="w-full px-6 py-3.5 rounded-pill bg-copper text-pine-tree font-semibold transition hover:bg-brandy disabled:opacity-60"
          >
            {submitting ? "Переходим к оплате…" : `Оплатить ${meta.price} ₽`}
          </button>
          <p className="text-brandy/50 text-[11px] leading-snug text-center">
            Картой или СБП через ЮKassa · доступ откроется сразу после оплаты
          </p>
          <p className="text-[11px] text-cream/40 text-center leading-snug">
            Нажимая «Оплатить», Вы соглашаетесь с{" "}
            <Link href="/privacy" className="underline underline-offset-2 hover:text-cream/70 transition-colors">
              обработкой персональных данных
            </Link>{" "}
            и{" "}
            <Link href="/offer" className="underline underline-offset-2 hover:text-cream/70 transition-colors">
              офертой
            </Link>
            .
          </p>
          {/* 2026-10-28 (аудит воронки), см. тот же комментарий в PaymentModal.tsx */}
          <p className="text-[11px] text-cream/40 text-center leading-snug">
            <Link href="/contacts" className="underline underline-offset-2 hover:text-cream/70 transition-colors">
              Реквизиты и условия возврата
            </Link>
          </p>
        </form>
      </div>
    </div>,
    document.body,
  );
}
