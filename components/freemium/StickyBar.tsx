"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import {
  CITY_PACKAGES,
  lockedRemaining,
  useUnlocked,
  type CityPackageType,
} from "@/lib/unlocked";
import { Link } from "@/i18n/navigation";
import { PaymentModal } from "./PaymentModal";
import { PackageComparisonModal } from "./PackageComparisonModal";
import { RestoreAccess } from "./RestoreAccess";
import { PackageIcon } from "@/components/icons/PackageIcons";
import { reachGoal } from "@/lib/metrika";

export function StickyBar({
  slug,
  isForeign,
  purchaseCount,
  countrySlug,
  countryName,
  cityName,
  context,
}: {
  slug: string;
  isForeign: boolean;
  /** Сайт-вайд число оплаченных заказов за последние 30 дней (см.
   *  lib/purchase-counts.ts). 2026-10-28: сам счётчик больше не выводится
   *  текстом (см. PurchaseCount.tsx — там это уже заменено на
   *  trust-бейджи), но проп остался как переключатель: показывать ли вообще
   *  строку доверия над кнопками (не показываем, если сайт только что
   *  запущен и подтверждённых оплат ещё 0 — см. исходный комментарий в
   *  PurchaseCount.tsx). Не передан/0 — строка не рендерится. */
  purchaseCount?: number;
  /** country_slug/country_ru этого города — только для cross-sell-ссылки
   *  ниже (remaining.length === 0, после покупки всех пакетов города).
   *  Не передан — просто не показываем ссылку на страну, остальное не
   *  ломается. */
  countrySlug?: string;
  countryName?: string;
  /** Название города — попадает в окно оплаты («Полный бюджет и места: Тбилиси»). */
  cityName?: string;
  /** "trip" — страница маршрутов: главный оффер плашки — «Места» (79 ₽,
   *  открывает остальные маршруты), а не «Все включено» (аудит 2026-11-30:
   *  на /trip были 19 % кликов и 0 оплат — плашка продавала то, чего
   *  человек на странице не просил). */
  context?: "trip";
}) {
  const t = useTranslations("stickyBar");
  const unlocked = useUnlocked(slug);
  const remaining = lockedRemaining(unlocked, isForeign);
  const [openPkg, setOpenPkg] = useState<CityPackageType | null>(null);
  // 2026-09-16: раньше тут был инлайн-тоггл «Показать все пакеты», который
  // просто разворачивал ещё одну строку кнопок с ценами — то есть на вопрос
  // «чем пакеты отличаются, кроме цены» так и не отвечал (фидбек: «каша в
  // голове», «нигде не нашла сравнения тарифов»). Теперь тот же вход открывает
  // полноценную таблицу сравнения (PackageComparisonModal) с чек-марками по
  // фичам каждого пакета.
  const [compareOpen, setCompareOpen] = useState(false);
  // Откуда открыто окно оплаты — параметр цели package_click (sticky_bar/compare).
  const [openSource, setOpenSource] = useState("sticky_bar");
  const openPackage = (pkg: CityPackageType, source = "sticky_bar") => {
    setOpenSource(source);
    setOpenPkg(pkg);
  };
  const openCompare = () => {
    reachGoal("compare_open", {
      path: typeof window !== "undefined" ? window.location.pathname : "",
    });
    setCompareOpen(true);
  };

  // 2026-11-30 (аудит воронки): на мобильном плашка висела с первого экрана,
  // до того как человек что-либо прочитал; первая кнопка покупки внутри
  // страницы города стоит ~на 9-м экране. Показываем плашку на мобильном
  // только после прокрутки на ~25 % страницы (но не дальше двух экранов) —
  // человек уже увидел, что именно продаётся. На десктопе плашка видна сразу
  // (md:translate-y-0 / md:opacity-100 на контейнере).
  const [scrolledEnough, setScrolledEnough] = useState(false);
  useEffect(() => {
    if (typeof window === "undefined") return;
    const check = () => {
      const vh = window.innerHeight;
      const scrollable = document.documentElement.scrollHeight - vh;
      const threshold = Math.min(0.25 * scrollable, 2 * vh);
      if (window.scrollY >= threshold) {
        setScrolledEnough(true);
        window.removeEventListener("scroll", check);
      }
    };
    check();
    window.addEventListener("scroll", check, { passive: true });
    return () => window.removeEventListener("scroll", check);
  }, []);

  // 2026-09-29 (продуктовый аудит): бар — position:fixed, из потока
  // документа не занимает места, поэтому на мобильном последний экран
  // футера (реквизиты, копирайт) физически перекрывался баром навсегда —
  // доскроллить до конца страницы было некуда, юр. информация становилась
  // недоступна. StickyBar рендерится в DOM ПОСЛЕ <Footer/> (см. city/[slug]/
  // page.tsx), поэтому обычный spacer-див тут футер не подвинет — вместо
  // этого пишем измеренную высоту бара в CSS-переменную на <html>, а Footer
  // читает её как свой padding-bottom (var(--sticky-bar-height, 0px) —
  // на страницах без бара переменной нет, фолбэк 0). Высоту не хардкодим:
  // контент бара плавает (строка соц-доказательства и "+N ₽ в Комбо" не
  // всегда есть) — ResizeObserver подстраивается сам при любых будущих правках.
  const barRef = useRef<HTMLDivElement | null>(null);
  const [barHeight, setBarHeight] = useState(0);

  useEffect(() => {
    const el = barRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const obs = new ResizeObserver((entries) => {
      const h = entries[0]?.borderBoxSize?.[0]?.blockSize ?? entries[0]?.contentRect.height;
      if (h) setBarHeight(h);
    });
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    document.documentElement.style.setProperty("--sticky-bar-height", `${barHeight}px`);
    return () => {
      document.documentElement.style.setProperty("--sticky-bar-height", "0px");
    };
  }, [barHeight]);

  // 2026-11-16 (мобильный маркетинговый аудит): на мобиле страница города —
  // ~41 экран скролла, этот бар — единственный CTA, который гарантированно
  // виден в любой точке страницы (раньше покупку можно было увидеть только
  // в hero или долистав обратно до низа). Но сам бар уже fixed на всю
  // длину страницы, и внутри контента есть свои крупные CTA-карточки
  // («Получить мой расчёт/Открыть за N ₽» — Calculator.tsx, MonthlyBudget.tsx,
  // StartupCosts.tsx, LockedSection.tsx, все помечены `data-paywall-cta`) —
  // когда такая карточка и так в кадре, этот бар снизу дублирует тот же
  // оффер вторым CTA одновременно на маленьком экране. На мобиле (<768px,
  // граница Tailwind `md`) прячем бар именно в эти моменты; на десктопе
  // не трогаем — там места на экране больше и сам аудит не находил там
  // проблемы с конверсией.
  const [hiddenByOverlap, setHiddenByOverlap] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || typeof IntersectionObserver === "undefined") return;
    const mq = window.matchMedia("(max-width: 767px)");

    let observer: IntersectionObserver | null = null;
    const visible = new Set<Element>();

    const setup = () => {
      observer?.disconnect();
      visible.clear();
      setHiddenByOverlap(false);
      if (!mq.matches) return;
      const targets = document.querySelectorAll<HTMLElement>("[data-paywall-cta]");
      if (targets.length === 0) return;
      observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) visible.add(entry.target);
            else visible.delete(entry.target);
          }
          setHiddenByOverlap(visible.size > 0);
        },
        { threshold: 0.2 }
      );
      targets.forEach((t) => observer!.observe(t));
    };

    setup();
    mq.addEventListener("change", setup);
    return () => {
      mq.removeEventListener("change", setup);
      observer?.disconnect();
    };
    // remaining.join(",") как dependency: после покупки локальная карточка
    // размонтируется (unlocked), а новых точек замка на странице не
    // появляется — пересобираем набор наблюдаемых элементов на каждое
    // изменение состава оставшихся пакетов, а не только один раз при монтаже.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [remaining.join(",")]);

  // 2026-10-29 (ночной аудит, #stickybar-post-purchase-crosssell): раньше
  // здесь было `return null` — после покупки ВСЕХ пакетов города единственная
  // точка повторной продажи (эта плашка) пропадала полностью именно в
  // момент максимального доверия, сразу после оплаты. unlock/remaining выше
  // не трогаем — только рендерим лёгкий cross-sell вместо null: ссылку на
  // обзор страны (если она передана) и на сравнение городов. Label "Жизнь в
  // {countryName}" — тот же паттерн без склонения именительного падежа, что
  // уже используется в CrossLinks этих же страниц (app/[locale]/city/[slug]/
  // page.tsx и др., "Жизнь в {c.country_ru}"), не новая грамматика.
  if (remaining.length === 0) {
    return (
      <div ref={barRef} className="fixed bottom-0 inset-x-0 z-40 px-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] md:px-6 md:pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
        <div className="max-w-5xl mx-auto rounded-2xl bg-surface-elevated/95 backdrop-blur-md border border-copper/20 shadow-xl px-3 py-2.5 md:px-4 flex items-center justify-center gap-x-4 gap-y-1.5 flex-wrap text-center">
          <span className="text-brandy/55 text-[11px] md:text-xs whitespace-nowrap">
            <span aria-hidden>✓</span> {t("allUnlocked")}
          </span>
          {countrySlug && (
            <Link
              href={`/country/${countrySlug}`}
              className="text-copper text-[11px] md:text-xs font-medium underline underline-offset-2 hover:text-brandy transition whitespace-nowrap"
            >
              {t("lifeInCountry", { country: countryName ?? t("countryFallback") })}
            </Link>
          )}
          <Link
            href="/compare"
            className="text-copper text-[11px] md:text-xs font-medium underline underline-offset-2 hover:text-brandy transition whitespace-nowrap"
          >
            {t("compareOtherCity")}
          </Link>
        </div>
      </div>
    );
  }

  const bundleSavings =
    remaining.reduce((sum, p) => sum + CITY_PACKAGES[p].price, 0) -
    CITY_PACKAGES.bundle.price;

  // 2026-09-30 (аудит монетизации): раньше primary-кнопкой был "budget"
  // (199 ₽, "Все цены") — сам факт трёх конкурирующих цен (149/199/249)
  // заставлял решать "какой из трёх" прямо перед оплатой, это лишний шаг
  // trения. Теперь при обоих незакрытых пакетах (самый частый случай — новый
  // посетитель) единственный герой-оффер — bundle (249 ₽, "мой полный
  // расчёт"): продаём результат ("сколько нужно лично мне"), а не строчки
  // цен. "budget" отдельно (199 ₽) — только downsell под героем, "places"
  // (149 ₽) как равноправная кнопка больше не показывается — доступен через
  // "Сравнить пакеты". Если один из двух уже куплен — оффер один и тот же,
  // бандл теряет смысл (переплата за уже открытое), просто показываем то,
  // что ещё заперто.
  // На /trip (context="trip") и пока «Места» не куплены: герой — «Места»,
  // рядом «Все включено» как расширение (а не наоборот).
  const tripMode = context === "trip" && remaining.includes("places");
  const hasBundleOffer = !tripMode && remaining.length === 2;
  const heroPkg: CityPackageType = tripMode
    ? "places"
    : hasBundleOffer
      ? "bundle"
      : remaining[0];
  const downsellPkg: CityPackageType | null = tripMode
    ? remaining.includes("bundle")
      ? "bundle"
      : null
    : hasBundleOffer
      ? "budget"
      : null;

  // 2026-10-28 (UI/UX-редизайн плашки, по правке Виктории с прод-скриншота
  // /city/tbilisi): "bundle" short-имя из lib/packages.ts уже каноническое —
  // "Все включено" (см. комментарий там же, 2026-09-21: единственное
  // каноническое название бандла, не плодить варианты по компонентам).
  // Здесь раньше было отдельное хардкодженное "Мой полный расчёт" — длиннее
  // на 5 символов и ломало кнопку на мобиле в 2 строки (flex-1 на узком
  // экране физически не вмещал текст в одну строку — сама по себе причина
  // лишней высоты бара, независимо от количества строк текста вокруг).
  // Используем short напрямую, не держим вторую копию имени пакета.
  // 2026-11-30: подпись героя — по результату, а не по внутреннему имени
  // пакета. «Все включено» → «Полный бюджет» (что получит человек); на /trip —
  // «Открыть маршруты». Каноническое имя пакета «Все включено» остаётся в
  // сравнении пакетов и в чеках; здесь только текст кнопки плашки.
  const heroLabel = tripMode
    ? t("tripHero")
    : heroPkg === "bundle"
      ? t("heroBundle")
      : CITY_PACKAGES[heroPkg].short;

  return (
    <>
      <div
        ref={barRef}
        className={`fixed bottom-0 inset-x-0 z-40 px-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] md:px-6 md:pb-[calc(1.5rem+env(safe-area-inset-bottom))] transition-[transform,opacity] duration-200 ease-out md:translate-y-0 md:opacity-100 ${
          hiddenByOverlap || !scrolledEnough
            ? "max-md:translate-y-[140%] max-md:opacity-0 max-md:pointer-events-none"
            : "translate-y-0 opacity-100"
        }`}
      >
        <div className="max-w-5xl mx-auto rounded-2xl bg-surface-elevated/95 backdrop-blur-md border border-copper/25 shadow-2xl p-2.5 md:p-3">
          {/* Строка доверия — одна строка, без переноса, короче прежней
              (была "Безопасная оплата через ЮKassa" — 32 символа отдельно от
              остальных двух пунктов; тут же всё дублирует текст, который
              пользователь и так увидит в PaymentModal/CountryPaymentModal
              прямо перед кнопкой "Оплатить" — см. components/freemium/
              PaymentModal.tsx:312-313). Оставляем как краткий якорь доверия
              на самой плашке, не повторяем длинно дважды.
              2026-11-18 (аудит вёрстки, п.8): скрыта на < 640px — три
              липких панели (шапка+табы+эта плашка) на мобиле вместе
              занимали ~36% экрана, бюджет высоты плашки ≤72px не оставлял
              места на отдельную строку доверия на самых узких экранах. */}
          {!!purchaseCount && (
            <p className="hidden sm:block text-brandy/55 text-[10.5px] text-center pb-1.5 whitespace-nowrap overflow-x-auto scrollbar-none">
              <span aria-hidden>✓</span> {t("trustOneTime")}
              <span aria-hidden className="text-brandy/30 mx-1.5">·</span>
              <span aria-hidden>✓</span> {t("trustForever")}
              <span aria-hidden className="text-brandy/30 mx-1.5">·</span>
              <span aria-hidden>🔒</span> {t("trustYookassa")}
            </p>
          )}

          {/* < 640px: одна строка — герой-кнопка + компактная ссылка на
              сравнение пакетов (там же теперь и "Уже оплатили?" —
              components/freemium/PackageComparisonModal.tsx). Раньше здесь
              было до 3 строк (траст + кнопки + сравнить/восстановить) —
              высота плашки с табами и шапкой съедала ~36% экрана 375×812
              (п.8 аудита вёрстки), а на 320px downsell-кнопка с shrink-0
              не сжималась и вылезала за правый край на ~11px. */}
          <div className="flex sm:hidden items-center gap-2 w-full">
            <button
              type="button"
              onClick={() => openPackage(heroPkg)}
              className="min-w-0 flex-1 rounded-xl bg-copper text-pine-tree font-semibold text-[13px] py-2.5 px-3 truncate hover:bg-brandy transition active:scale-95"
            >
              {heroPkg === "bundle" && <PackageIcon pkg="bundle" size={14} className="mr-0.5 inline -mt-0.5" />}
              {heroLabel} — {CITY_PACKAGES[heroPkg].price} ₽
            </button>
            <button
              type="button"
              onClick={openCompare}
              className="shrink-0 text-copper text-[12px] font-medium underline underline-offset-2 hover:text-brandy transition whitespace-nowrap px-1"
            >
              {t("otherPackages")}
            </button>
          </div>

          {/* 640–767px (sm..md): hero-кнопка (bundle, если оба пакета ещё
              заперты) + downsell outline рядом — больше горизонтального
              места, чем на < 640px, поэтому обе кнопки показываем полностью.
              min-w-0 flex-1 на обеих (было shrink-0 на downsell) — если
              текст всё же не влезает, кнопка сжимается и переносит текст,
              а не вылезает за карточку. */}
          <div className="hidden sm:flex md:hidden items-center gap-2 w-full">
            <button
              type="button"
              onClick={() => openPackage(heroPkg)}
              className="min-w-0 flex-1 rounded-xl bg-copper text-pine-tree font-semibold text-[13px] py-2.5 px-3 text-center hover:bg-brandy transition active:scale-95"
            >
              {heroPkg === "bundle" && <PackageIcon pkg="bundle" size={14} className="mr-0.5 inline -mt-0.5" />}
              {heroLabel} — {CITY_PACKAGES[heroPkg].price} ₽
            </button>
            {downsellPkg && (
              <button
                type="button"
                onClick={() => openPackage(downsellPkg)}
                className="min-w-0 flex-1 rounded-xl border border-copper/50 text-copper font-medium text-[13px] py-2.5 px-3 text-center hover:bg-copper/10 transition active:scale-95"
              >
                {CITY_PACKAGES[downsellPkg].short} — {CITY_PACKAGES[downsellPkg].price} ₽
              </button>
            )}
          </div>

          {/* Десктоп: та же иерархия — hero-pill выделена копером, downsell
              рядом приглушённым. Было 2 отдельных ряда (кнопки отдельно,
              потом "Сравнить"/"Открывается сразу"/"Уже оплатили" тремя
              строками ниже) — теперь всё в одном ряду: левый кластер
              (flex-1) против "Уже оплатили?", прижатого к правому краю. */}
          <div className="hidden md:flex items-center gap-4 overflow-x-auto scrollbar-none">
            <div className="flex items-center gap-3 flex-1 min-w-0">
              <span className="text-brandy/60 text-xs uppercase tracking-wider pl-2 pr-1 whitespace-nowrap">
                {t("openLabel")}
              </span>
              <button
                type="button"
                onClick={() => openPackage(heroPkg)}
                className="shrink-0 inline-flex items-center gap-1.5 px-4 md:px-5 py-2 min-h-[40px] rounded-pill bg-copper text-pine-tree text-sm font-semibold border border-copper transition hover:bg-brandy whitespace-nowrap"
              >
                {heroPkg === "bundle" && <PackageIcon pkg="bundle" size={14} />}
                <span>{heroLabel}</span>
                <span className="font-semibold tabular-nums">{CITY_PACKAGES[heroPkg].price} ₽</span>
                {heroPkg === "bundle" && bundleSavings > 0 && (
                  <span className="font-medium text-pine-tree/70 text-xs">−{bundleSavings} ₽</span>
                )}
              </button>
              {downsellPkg && (
                <button
                  type="button"
                  onClick={() => openPackage(downsellPkg)}
                  className="shrink-0 inline-flex items-center gap-1.5 px-3.5 md:px-4 py-2 min-h-[40px] rounded-pill bg-surface-elevated hover:bg-surface-elevated text-cream text-sm border hairline transition whitespace-nowrap"
                >
                  <span>{CITY_PACKAGES[downsellPkg].short}</span>
                  <span className="font-semibold tabular-nums">{CITY_PACKAGES[downsellPkg].price} ₽</span>
                </button>
              )}
              <button
                type="button"
                onClick={openCompare}
                className="text-brandy/70 text-xs underline underline-offset-2 hover:text-brandy transition whitespace-nowrap"
              >
                {t("comparePackages")}
              </button>
            </div>
            <RestoreAccess slug={slug} />
          </div>

          {/* 640–767px (sm..md): сравнение + восстановление доступа одной
              строкой. На < 640px этот ряд не рендерится — чтобы влезть в
              бюджет высоты плашки ≤72px ссылка «другие пакеты» уже есть в
              компактном ряду с кнопкой выше, а «Уже оплатили?» переехала в
              подвал самой модалки сравнения (см. PackageComparisonModal). */}
          <div className="hidden sm:flex md:hidden items-center justify-between gap-2 pt-1.5 px-0.5">
            <button
              type="button"
              onClick={openCompare}
              className="text-brandy/70 text-[11px] underline underline-offset-2 hover:text-brandy transition whitespace-nowrap"
            >
              {hasBundleOffer && bundleSavings > 0 ? `${t("cheaperByPrefix", { amount: bundleSavings })} ` : ""}
              {t("comparePackages")}
            </button>
            <RestoreAccess slug={slug} />
          </div>
        </div>
      </div>

      <PaymentModal
        slug={slug}
        pkg={openPkg}
        onClose={() => setOpenPkg(null)}
        cityName={cityName}
        source={openSource}
      />
      <PackageComparisonModal
        open={compareOpen}
        onClose={() => setCompareOpen(false)}
        onBuy={(pkg) => openPackage(pkg, "compare")}
        slug={slug}
      />
    </>
  );
}
