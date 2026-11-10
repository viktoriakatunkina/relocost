import type { Metadata } from "next";
import { routing, type Locale } from "@/i18n/routing";

const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://relocost.ru"
).replace(/\/$/, "");

// Абсолютный URL страницы для конкретной локали с учётом as-needed-префикса:
//   ru → {site}/path
//   en → {site}/en/path
//   uz → {site}/uz/path
// path всегда начинается со «/» (например "/" или "/city/tbilisi").
export function localizedUrl(path: string, locale: Locale): string {
  const clean = path === "/" ? "" : path;
  if (locale === routing.defaultLocale) return `${SITE_URL}${clean || "/"}`;
  return `${SITE_URL}/${locale}${clean}`;
}

// og:locale в формате xx_XX для каждой локали сайта (единственный источник —
// раньше дублировался отдельной константой в app/[locale]/layout.tsx).
export const OG_LOCALE: Record<Locale, string> = {
  ru: "ru_RU",
  en: "en_US",
  uz: "uz_UZ",
};

// Абсолютный URL og:image/twitter:image для страницы `path` в конкретной
// локали — строится тем же `localizedUrl()`, что и canonical/hreflang, а НЕ
// через автоматическую файловую конвенцию Next.js (opengraph-image.tsx в
// [locale]-сегменте).
//
// Почему не файловая конвенция: Next.js сам строит URL такой картинки из
// ЛИТЕРАЛЬНОГО значения динамического сегмента `locale`, не зная о
// localePrefix:'as-needed' — для дефолтной локали (ru), у которой в реальных
// URL нет префикса, автогенерация всё равно подставляет буквальный "/ru/" в
// адрес картинки. Такой адрес сам next-intl-middleware считает «лишним
// префиксом» и 307-редиректит на беспрификсный путь — то есть заявленный в
// og:image/twitter:image URL никогда не резолвится напрямую (аудит,
// #og-image-locale-redirect, 2026-11). Передавая `images` явно в
// generateMetadata (openGraph.images И twitter.images — оба, иначе файловая
// конвенция всё равно подставит свой battled URL в тот из двух тегов, где
// `images` не указан явно, см. mergeStaticMetadata в next/dist/lib/metadata),
// мы отключаем автоподстановку и строим корректный, не редиректящий адрес.
//
// Для untranslated-разделов (city/country/compare/blog/about — см.
// middleware.ts UNTRANSLATED_SECTION) `locale`, с которым реально вызывается
// эта функция, всегда равен routing.defaultLocale: en/uz-запросы к этим
// разделам middleware переписывает на ru ДО того, как Next.js резолвит
// [locale]-сегмент, поэтому у таких страниц ПРАВИЛЬНО получать один и тот же
// (ru, без префикса) адрес картинки на всех трёх внешних URL — это отражает
// то, что страница по всем трём адресам отдаёт буквально один и тот же HTML.
// Для страниц с реальным переводом интерфейса (rating, главная) здесь
// получаются три разных адреса — ровно то, что нужно.
export function buildOgImage(
  path: string,
  locale: Locale,
  alt: string,
): { url: string; width: number; height: number; alt: string } {
  const base = localizedUrl(path, locale).replace(/\/$/, "");
  return { url: `${base}/opengraph-image`, width: 1200, height: 630, alt };
}

// Общие OpenGraph-поля (url, siteName, locale), которые теряются на дочерней
// странице: если generateMetadata там задаёт собственный объект `openGraph`,
// Next.js заменяет весь объект родителя (см. app/[locale]/layout.tsx)
// целиком, а не сливает поля (аудит, #og-url-sitename-locale-missing,
// 2026-11). Разворачивать спредом перед остальными полями:
//   openGraph: { ...buildOpenGraphDefaults(path, locale), title, description, type }
export function buildOpenGraphDefaults(
  path: string,
  locale: Locale,
): { url: string; siteName: string; locale: string } {
  return {
    url: localizedUrl(path, locale),
    siteName: "Relocost",
    locale: OG_LOCALE[locale],
  };
}

// alternates для metadata: canonical текущей локали + hreflang на локали, где
// перевод РЕАЛЬНО существует, и x-default (на дефолтную локаль). Передаём
// «локале-независимый» путь — тот же для всех языков (языковые версии
// различаются только префиксом).
//
// 2026-09-09. Раньше hreflang безусловно перечислял все три локали, хотя
// контент на /en и /uz для большинства страниц — тот же русский текст
// (у блога — вообще 0 переведённых статей из ~4258). Для поисковика это
// ложный сигнал: он получает заявку «вот английская версия», идёт по ней и
// находит дубль русской страницы. Теперь вызывающий код обязан честно
// сказать, для каких локалей перевод есть (`translatedLocales`).
//
// Правила:
//   • дефолтная локаль (ru) в hreflang и x-default есть всегда — она источник;
//   • en/uz попадают в hreflang, только если перечислены в translatedLocales;
//   • если текущая локаль в список НЕ входит (страница отдаётся как русский
//     фолбэк), canonical указывает на ru-версию, а не на саму себя — это
//     говорит поисковику «это не отдельная страница, индексируй русскую».
export function buildAlternates(
  path: string,
  locale: Locale,
  options?: { translatedLocales?: readonly Locale[] },
): NonNullable<Metadata["alternates"]> {
  const translated = options?.translatedLocales;
  const isTranslated = (l: Locale) =>
    l === routing.defaultLocale || !translated || translated.includes(l);

  const languages: Record<string, string> = {};
  for (const l of routing.locales) {
    if (isTranslated(l)) languages[l] = localizedUrl(path, l);
  }
  // x-default указывает на дефолтную (русскую) версию без префикса.
  languages["x-default"] = localizedUrl(path, routing.defaultLocale);

  return {
    canonical: localizedUrl(
      path,
      isTranslated(locale) ? locale : routing.defaultLocale,
    ),
    languages,
  };
}

// Хелпер для разделов, где перевода нет ни на одном языке (сейчас это весь
// блог). Всегда: canonical на русскую версию, hreflang только ru + x-default.
export function buildRuOnlyAlternates(
  path: string,
): NonNullable<Metadata["alternates"]> {
  return buildAlternates(path, routing.defaultLocale, {
    translatedLocales: [routing.defaultLocale],
  });
}

// robots для страниц, которые существуют на всех локалях по URL, но реально
// переведены только на части из них (города/страны — тот же набор
// `translatedLocales`, что уже отдаёт translatedLocalesFor() для sitemap.ts
// и buildAlternates() выше).
//
// 2026-10-29. До этого страницы вроде /uz/city/moscow отдавали 200 с тем же
// русским текстом, canonical честно уводил на /city/moscow, но meta robots
// наследовался от корневого layout (index:true, follow:true) безусловно —
// сайтмап такие URL не включает (translatedLocalesFor их отфильтровывает),
// но сам URL живой, и краулер, пришедший по ссылке (не по сайтмапу), может
// утащить дубль в индекс. Явный noindex — страховка сверх canonical, который
// краулеры иногда игнорируют.
export function buildRobotsForTranslation(
  locale: Locale,
  translatedLocales: readonly Locale[],
): NonNullable<Metadata["robots"]> {
  const isTranslated =
    locale === routing.defaultLocale || translatedLocales.includes(locale);
  return isTranslated
    ? { index: true, follow: true, googleBot: { index: true, follow: true } }
    : { index: false, follow: true, googleBot: { index: false, follow: true } };
}
