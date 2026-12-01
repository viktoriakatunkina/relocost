"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useLocale } from "next-intl";
import { Link } from "@/i18n/navigation";
import {
  PACKAGES,
  CITY_PACKAGES,
  PACKAGE_DESCRIPTIONS,
  addUnlocked,
  setPendingPayment,
  markCheckoutStarted,
  savePurchaseEmail,
  readPurchaseEmail,
  type PackageType,
} from "@/lib/unlocked";
import { reachGoal } from "@/lib/metrika";
import { PackageIcon } from "@/components/icons/PackageIcons";

// Параметры для целей Метрики воронки оплаты (2026-11-30, аудит «утечки после
// клика»): раньше package_click и checkout_* шли без параметров — не было
// видно ни пакета, ни страницы, ни откуда открыли окно. Без PII (email сюда
// не кладём).
function goalParams(
  pkg: PackageType | null,
  source?: string,
  extra?: Record<string, unknown>,
): Record<string, unknown> {
  return {
    pkg,
    price: pkg ? PACKAGES[pkg]?.price : undefined,
    path: typeof window !== "undefined" ? window.location.pathname : "",
    source: source ?? "other",
    ...extra,
  };
}

// Название окна по результату, а не по внутреннему имени пакета: «Все включено»
// ничего не говорило человеку о том, что он получит (аудит 2026-11-30).
function modalTitle(pkg: PackageType, label: string, cityName?: string): string {
  if (!cityName) return label;
  if (pkg === "bundle") return `Полный бюджет и места: ${cityName}`;
  if (pkg === "budget") return `Все цены и бюджет: ${cityName}`;
  if (pkg === "places") return `Лучшие места: ${cityName}`;
  return label;
}

export function PaymentModal({
  slug,
  pkg,
  onClose,
  cityName,
  source,
}: {
  slug: string;
  pkg: PackageType | null;
  onClose: () => void;
  /** Название города для саммари заказа перед оплатой («вы покупаете X для
   *  Тбилиси») — необязательно: не во всех точках вызова город уже есть под
   *  рукой (см. LockedSection/StickyBar/PricesTable), и без него саммари
   *  просто не показывает вторую строку, а не ломается. */
  cityName?: string;
  /** Откуда открыто окно (sticky_bar / locked_section / compare / …) — только
   *  для параметров целей Метрики. */
  source?: string;
}) {
  const locale = useLocale();
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);
  const [emailTouched, setEmailTouched] = useState(false);

  useEffect(() => setMounted(true), []);

  // Закрытие окна с сигналом в Метрику: «открыл и закрыл, не дойдя до email» и
  // «дошёл до email и закрыл» — разные причины потери, раньше обе были
  // невидимы (в аналитике оставался только package_click).
  function closeTracked() {
    reachGoal(
      "checkout_modal_close",
      goalParams(pkg, source, { email_touched: emailTouched, email_filled: !!email }),
    );
    onClose();
  }

  useEffect(() => {
    if (!pkg) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        reachGoal(
          "checkout_modal_close",
          goalParams(pkg, source, { email_touched: emailTouched, email_filled: !!email, via: "esc" }),
        );
        onClose();
      }
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [pkg, onClose, source, emailTouched, email]);

  // Подставляем email прошлой покупки/попытки (savePurchaseEmail кладёт его в
  // localStorage при уходе на оплату) — меньше трения у повторных покупателей.
  useEffect(() => {
    if (!pkg) return;
    const saved = readPurchaseEmail();
    if (saved) setEmail((cur) => cur || saved);
    setEmailTouched(false);
  }, [pkg]);

  // Цель Метрики "Клик по кнопке покупки пакета" — модалка открывается
  // ТОЛЬКО как прямой результат клика по одной из кнопок "Купить"/"Открыть
  // за N ₽" (StickyBar, LockedSection, Calculator, MonthlyBudget,
  // PricesTable и т.д.) — единая точка, чтобы не дублировать вызов в
  // каждом месте вызова модалки.
  useEffect(() => {
    if (pkg) reachGoal("package_click", goalParams(pkg, source));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pkg]);

  if (!pkg) return null;
  const meta = PACKAGES[pkg];

  const PACKAGE_BULLETS: Record<string, string[]> = {
    places: [
      "Конкретные названия, адреса и советы по каждому месту",
      "Кафе, рестораны, рынки, коворкинги и лучшие районы",
      "Проверено переехавшими — не туристические ловушки",
    ],
    budget: [
      "Полный прайс по всем статьям расходов — 40+ позиций",
      "Аренда, еда, транспорт, коммуналка, связь, медицина",
      "Реальные диапазоны цен, не усредненные данные",
    ],
    bundle: [
      "Все цены по 40+ статьям расходов — полная картина",
      "Лучшие места с адресами — кафе, рынки, коворкинги",
      "Все в одном платеже — не нужно выбирать по отдельности",
    ],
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
  const bullets = PACKAGE_BULLETS[pkg] ?? [];

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    // Email обязателен — сервер (app/api/payment/create) всё равно жёстко
    // требует его и вернёт 400, если пусто. Раньше здесь трактовалось как
    // необязательное (подпись "необязательно" + эта проверка пропускала
    // пустое значение) — пользователь оставлял поле пустым, жал "Оплатить"
    // и упирался в серверную ошибку про то же поле. 2026-09-01: приведено
    // к тому же паттерну, что уже работает в CountryPaymentModal.tsx.
    reachGoal("checkout_submit_click", goalParams(pkg, source));
    if (!email || !email.includes("@")) {
      reachGoal("checkout_invalid_email", goalParams(pkg, source, { reason: "empty_or_no_at" }));
      setError("Укажите email — по нему восстановите доступ на другом устройстве.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/payment/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug, pkg, email, locale }),
      });
      const data = await res.json();

      if (!res.ok) {
        // Цель "checkout_error" — слепая зона воронки (2026-10-29): раньше
        // между открытием модалки (package_click) и успехом (payment_success)
        // не было ни одного сигнала об отказе — серверная ошибка создания
        // платежа была не видна в Метрике вообще. Код причины — короткий
        // HTTP-статус, не PII.
        reachGoal("checkout_error", goalParams(pkg, source, { reason: `http_${res.status}` }));
        setError(data?.error || "Не удалось создать платеж. Попробуйте еще раз.");
        setSubmitting(false);
        return;
      }

      // Demo-режим: ключи ЮKassa еще не подключены — открываем локально.
      if (data?.demo) {
        addUnlocked(slug, pkg!);
        setSubmitting(false);
        onClose();
        alert(
          `Оплата ЮKassa скоро будет подключена. Сейчас «${meta.label}» открыт для демонстрации.`,
        );
        return;
      }

      // Боевой режим: запоминаем платеж для серверной проверки после возврата
      // и уходим на страницу оплаты ЮKassa. Email кладём в localStorage —
      // по нему восстановим доступ, даже если sessionStorage потеряется.
      if (data?.confirmation_url) {
        savePurchaseEmail(email);
        // Метка «ушли на оплату» живёт в localStorage: sessionStorage часто
        // теряется при возврате через СБП/банковское приложение, и тогда
        // цель "payment_success" не срабатывала вовсе (в Метрике было 0
        // достижений при реальных оплатах). См. VerifyOnReturn.
        markCheckoutStarted(slug, pkg!);
        if (data?.payment_id) {
          setPendingPayment({ payment_id: data.payment_id, slug, pkg: pkg! });
        }
        // Цель "checkout_submitted" — фиксирует сам факт ухода на оплату
        // ЮKassa, до того как произойдёт редирект (fire-and-forget, не
        // блокирует переход).
        reachGoal("checkout_submitted", goalParams(pkg, source));
        window.location.href = data.confirmation_url;
        return;
      }

      reachGoal("checkout_error", goalParams(pkg, source, { reason: "no_confirmation_url" }));
      setError("ЮKassa не вернула ссылку на оплату. Попробуйте еще раз.");
      setSubmitting(false);
    } catch {
      reachGoal("checkout_error", goalParams(pkg, source, { reason: "network" }));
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
  // Раскладка модалки рассчитана на мобильный (67% трафика).
  //
  // Было (до 2026-09-09): overlay `flex items-center` + карточка без
  // ограничения высоты и без прокрутки. На iPhone карточка (690-720px)
  // не влезала в вьюпорт (664px): заголовок пакета обрезался сверху, строка
  // «Оплата картой или СБП» — снизу, прокрутить было нельзя (overflow не
  // задан). А при открытии клавиатуры вьюпорт падает до ~380px, и кнопка
  // «Оплатить» уезжала на y≈430 — то есть в момент максимального намерения
  // пользователь видел поле email и НЕ видел кнопки оплаты вообще.
  //
  // Стало (2026-09-09): на мобильном — bottom sheet во всю ширину; карточка =
  // flex-колонка с max-h 92dvh, где прокручивается только описание, а поле
  // email + кнопка «Оплатить» закреплены в нижней нескроллящейся части.
  //
  // Регресс (найден 2026-09-23): позже добавили блок «Ваш заказ» (~219px,
  // дублировал буллеты, уже показанные выше) в нескроллящийся футер —
  // общая высота нескроллящейся нижней части выросла до ~510px. На
  // компактных экранах (iPhone SE/8-класс, 375×667) с открытой клавиатурой
  // видимая высота падает до ~376px — кнопка «Оплатить» физически уезжала
  // за пределы экрана, и её нельзя было доскроллить, потому что футер был
  // `shrink-0` (не участвовал в прокрутке). Подтверждено метрикой: клики по
  // "package_click" шли, а pending-записи в purchases не создавались вовсе.
  //
  // Стало (2026-09-23): шапка + описание + футер (саммари заказа, email,
  // кнопка) — единый прокручиваемый контейнер. Плюс саммари заказа сокращён
  // до одной строки (без повтора буллетов). Теперь на любом экране, даже
  // при нехватке места, пользователь может прокрутить карточку целиком и
  // физически добраться до кнопки «Оплатить» — она никогда не обрезана
  // нескроллящимся контейнером.
  if (!mounted) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center sm:p-4 bg-pine-tree/80 backdrop-blur-sm"
      onClick={closeTracked}
    >
      <div
        className="w-full sm:max-w-md max-h-[100dvh] sm:max-h-[85vh] overflow-y-auto overflow-x-hidden overscroll-contain rounded-t-3xl sm:rounded-2xl bg-surface-elevated border-cream/15 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 px-5 pt-5 pb-3 md:px-8 md:pt-7">
          <div>
            <div className="flex items-center gap-2 text-copper uppercase text-xs tracking-wider mb-1.5">
              <PackageIcon pkg={pkg} size={14} />
              <span>Пакет</span>
            </div>
            <h3 className="font-serif text-xl md:text-2xl text-cream leading-tight">
              {modalTitle(pkg, meta.label, cityName)}
            </h3>
          </div>
          <button
            type="button"
            onClick={closeTracked}
            className="text-brandy/60 hover:text-cream text-3xl leading-none -mt-1 p-1"
            aria-label="Закрыть"
          >
            ×
          </button>
        </div>

        <div className="px-5 md:px-8 pb-2">
          <p className="text-brandy/80 mb-4 leading-relaxed text-sm md:text-base">
            {PACKAGE_DESCRIPTIONS[pkg]}
          </p>

          {bullets.length > 0 && (
            <div className="rounded-xl bg-pine-tree/40 border border-cream/8 px-4 py-3.5 space-y-1.5">
              <p className="text-brandy/60 text-xs uppercase tracking-wider mb-2">
                Что Вы получите
              </p>
              {bullets.map((b) => (
                <p key={b} className="text-brandy/90 text-sm leading-snug flex gap-2">
                  <span className="text-copper shrink-0" aria-hidden>•</span>
                  {b}
                </p>
              ))}
            </div>
          )}

          <div className="mt-3 space-y-1.5">
            <p className="text-brandy/70 text-xs leading-snug flex gap-2">
              <span className="text-copper shrink-0" aria-hidden>✓</span>
              Разовый платеж без подписки — доступ к материалу остается у Вас
            </p>
            {pkg === "bundle" && (
              <p className="text-brandy/70 text-xs leading-snug flex gap-2">
                <span className="text-copper shrink-0" aria-hidden>✓</span>
                «{CITY_PACKAGES.budget.short}» и «{CITY_PACKAGES.places.short}» уже входят в «{CITY_PACKAGES.bundle.short}» — отдельно покупать их не нужно
              </p>
            )}
          </div>
        </div>

        {/* Футер — часть общего прокручиваемого контейнера (см. комментарий
            выше про регресс 2026-09-23): не выносим в отдельный
            нескроллящийся блок, иначе кнопка «Оплатить» снова может уехать
            за пределы экрана на компактных вьюпортах. */}
        <form
          onSubmit={onSubmit}
          className="border-t border-cream/10 px-5 md:px-8 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] space-y-3"
        >
          {/* Саммари заказа перед оплатой — компактная строка (пакет + город +
              цена) прямо перед кнопкой «Оплатить», без повтора буллетов
              ценности (они уже показаны выше в теле модалки). Сокращено
              2026-09-23 — полный блок с буллетами почти вернул футер к
              непроходимой высоте на SE-классе. */}
          <div className="flex items-center justify-between gap-3 rounded-xl border border-copper/25 bg-pine-tree/40 px-4 py-2.5">
            <p className="min-w-0 flex items-center gap-1.5 text-cream text-sm font-semibold leading-snug">
              <PackageIcon pkg={pkg} size={16} />
              {/* 2026-12-01: раньше здесь был длинный label с truncate, и на
                  телефоне город пропадал в обрезанном конце («Полный список
                  расходов с ценами …»). Короткое имя пакета + город, с
                  переносом строки вместо обрезки. */}
              <span className="min-w-0 break-words">
                {meta.short}
                {cityName ? ` · ${cityName}` : ""}
              </span>
            </p>
            <p className="shrink-0 text-copper text-sm font-bold">{meta.price} ₽</p>
          </div>
          <label className="block">
            <span className="block text-brandy/70 text-sm mb-2">
              Email <span className="text-copper">*</span>
              <span className="text-brandy/50 ml-1 text-xs">
                — на него придут ссылка на доступ и чек об оплате
              </span>
            </span>
            <input
              type="email"
              inputMode="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onFocus={() => {
                if (!emailTouched) {
                  setEmailTouched(true);
                  reachGoal("checkout_email_focus", goalParams(pkg, source));
                }
              }}
              onInvalid={() =>
                reachGoal("checkout_invalid_email", goalParams(pkg, source, { reason: "native" }))
              }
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
            Картой или СБП через ЮKassa · доступ откроется сразу после оплаты · чек придет на email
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
          {/* 2026-10-28 (аудит воронки): реквизиты и условия возврата на
              /contacts уже написаны честно и подробно, но нигде не
              всплывали именно в момент колебания на чекауте — только
              /privacy и /offer. */}
          <p className="text-[11px] text-cream/40 text-center leading-snug">
            Продавец — самозанятый.{" "}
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
