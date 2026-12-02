import createMiddleware from "next-intl/middleware";
import { NextResponse, type NextRequest } from "next/server";
import { routing } from "./i18n/routing";
import blogRedirectsConfig from "./config/blog-redirects.json";
import translatedContentManifest from "./config/translated-content-manifest.json";
import { blogRedirectPath } from "./lib/blog-redirect-path";

// next-intl middleware: определяет локаль и переписывает запрос на
// app/[locale]/... . Для ru (as-needed) — без префикса.
const intlMiddleware = createMiddleware(routing);

// ───────────────────────────────────────────────────────────────────────────
// Непереведённые разделы: отдаём русскую версию по en/uz-адресу.
//
// Проблема (подтверждена записями Вебвизора 09.09.2026): на /en/blog/* и
// /uz/blog/* шапка, футер и хлебные крошки переводились через next-intl, а
// САМ ТЕКСТ СТАТЬИ оставался стопроцентно русским — переведено 0 статей из
// ~4258. Пользователь видел английское меню над русской статьёй, что выглядит
// как баг, а поисковик получал ложный сигнал «это английская версия».
//
// Решение: для таких разделов middleware внутренним rewrite отдаёт русскую
// страницу (locale = ru) прямо по адресу /en/... . URL в браузере НЕ меняется,
// ответ остаётся 200 — уже накопленный органический трафик на /en и /uz
// (сотни визитов в месяц) никуда не девается, редиректов нет. Меняется только
// то, что интерфейс вокруг русского текста тоже становится русским: язык
// страницы перестаёт быть разнобоем.
//
// Побочный SEO-эффект (в плюс): раз params.locale = ru, страница сама собой
// отдаёт canonical на русскую версию — см. lib/i18n-seo.ts.
//
// Когда блог реально переведут — достаточно убрать /blog из этого списка.
// /news — тот же принцип: новости пишутся и публикуются только на русском
// (см. scripts/seed-50-news-sep2026.mjs), переводов не будет по дизайну.
//
// 2026-09-30 (SEO-аудит): тот же разнобой языков подтверждён ещё на 3
// разделах — /compare тянет сравнение из Supabase/COUNTRY_CONTENT, где есть
// только русский; /about — статичная редакторская страница, целиком
// захардкожена по-русски в самом компоненте, даже H1 не переведён. Только
// /, /search и другие UI-only страницы (чистый next-intl без БД-контента)
// реально переведены — их в список НЕ добавляем.
//
// /city и /country были в этом списке до 2026-11 — находка форензик-аудита
// #1: regex рероутил ВСЕ /en|uz/city и /en|uz/country безусловно, хотя к
// этому моменту 99 городов и 25 стран уже имели полноценный перевод в
// content/i18n/{en,uz}/{cities,countries}/*.json (см. lib/content-i18n.ts) —
// sitemap.ts честно заявлял hreflang на эти переводы, а живой HTTP всё равно
// отдавал русский рероутом. Теперь /city и /country проверяются per-slug
// ниже (CITY_COUNTRY_PATH + translatedSlugs) — рероут на ru остаётся только
// для городов/стран, у которых перевода правда нет.
//
// 2026-12-01 (R-26): добавлены list, tariffs, contacts, embed — тексты этих
// страниц захардкожены по-русски (26 /en|uz/list/* были самоканоничными
// русскими дублями в sitemap, на /en/tariffs стоял lang=en при русском тексте).
// Теперь en/uz-адреса отдают русскую версию с canonical на ru, как блог.
const UNTRANSLATED_SECTION =
  /^\/(?:en|uz)(\/(?:blog|news|compare|about|list|tariffs|contacts|embed)(?:\/.*)?)$/;

// Манифест переведённых слагов (config/translated-content-manifest.json,
// генерируется scripts/gen-translated-content-manifest.mjs) — статический
// JSON-import, как blogRedirectsConfig выше: middleware по умолчанию живёт в
// Edge Runtime без доступа к node:fs, живое чтение content/i18n/**/*.json
// отсюда невозможно. Сеты строятся один раз при старте модуля.
type TranslatedManifest = Record<"en" | "uz", Record<"cities" | "countries", string[]>>;
const manifest = translatedContentManifest as TranslatedManifest;
const translatedSlugs: Record<"en" | "uz", Record<"cities" | "countries", Set<string>>> = {
  en: { cities: new Set(manifest.en.cities), countries: new Set(manifest.en.countries) },
  uz: { cities: new Set(manifest.uz.cities), countries: new Set(manifest.uz.countries) },
};

// /city/<slug>/trip — ВСЕГДА на ru, независимо от перевода текста города: у
// маршрутов на день dynamicParams=false и generateStaticParams отдаёт
// ТОЛЬКО { locale: "ru" } (app/[locale]/city/[slug]/trip/page.tsx) — это
// структурное ограничение, en/uz там не существует вообще ни для одного
// города. Матчится и обрабатывается в middleware() РАНЬШЕ CITY_COUNTRY_PATH
// ниже (возвращает раньше, чем тот успеет что-то сделать с тем же путём).
const CITY_TRIP_PATH = /^\/(?:en|uz)(\/city\/[^/]+\/trip(?:\/.*)?)$/;

// /en|uz/(city|country)/<slug>(/<rest>)? — per-slug проверка перевода для
// всего остального в этих двух разделах (сама страница города/страны,
// /city/<slug>/budget, /city/<slug>/prices — все три генерируются статикой
// на все 3 локали с dynamicParams=true, см. соответствующие page.tsx).
const CITY_COUNTRY_PATH = /^\/(en|uz)\/(city|country)\/([^/]+)(\/.*)?$/;

// ───────────────────────────────────────────────────────────────────────────
// Редиректы дублей блога (перенесено из next.config.mjs redirects(), см. git
// blame): 760 пар "проигравший slug" -> "выживший slug"
// (config/blog-redirects.json, ключ "redirects"). При 760 записях × 2
// варианта пути (ru без префикса + /:locale(en|uz)/) next.config.mjs
// redirects() генерировал ~1520 маршрутов, и Next.js на билде предупреждал
// "total number of custom routes exceeds 1000, this can reduce performance"
// — redirects() матчит их последовательным перебором. Здесь тот же результат
// даёт один O(1)-лукап по Map. Карта строится один раз при старте модуля
// (import выполняется один раз на процесс), не на каждый запрос.
//
// Путь для ru (без префикса) матчится ПЕРЕД тем как next-intl-middleware
// (intlMiddleware ниже) успевает что-то переписать — здесь мы ещё видим
// оригинальный /blog/:slug. Для en/uz путь уже содержит префикс локали.
// Статический import JSON (не readFileSync): middleware по умолчанию
// выполняется в Edge Runtime, где нет доступа к node:fs — JSON вместо этого
// вкомпилируется в бандл на этапе сборки (resolveJsonModule в tsconfig).
const blogRedirectsMap: Map<string, string> = new Map(
  Object.entries(
    blogRedirectsConfig.redirects as Record<string, string>,
  ),
);

const BLOG_SLUG_PATH = /^(?:\/(en|uz))?\/blog\/([^/]+)\/?$/;

// 2026-09-30: /blog/page/1 (дубль /blog) и не-канонический порядок пары
// /compare/[b]-vs-[a] раньше редиректились через permanentRedirect() внутри
// самих page.tsx — но self-hosted Next.js 14.2 на ISR/SSG-страницах отдаёт
// такой редирект с кодом 307, а не заявленным 308 (permanentRedirect
// корректно выставляет Location, только статус-код теряется при кешировании
// статической/ISR-страницы). Проверено вживую curl'ом на некэшированном URL
// после деплоя 043d0f8. Перенесли обе проверки в middleware — тут редирект
// собирается вручную через NextResponse.redirect(url, 308) на каждый запрос,
// без статического кеша, тем же проверенным способом, что уже работает для
// blogRedirectsMap выше. Старые permanentRedirect() в page.tsx оставлены —
// они больше не должны срабатывать (middleware матчит эти пути раньше), но
// это безопасный fallback, если сюда когда-нибудь попадёт запрос в обход
// middleware (например, прямой вызов page-компонента в тестах).
const BLOG_PAGE_ONE_PATH = /^(?:\/(?:en|uz))?\/blog\/page\/1\/?$/;
const COMPARE_PAIR_PATH = /^(?:\/(?:en|uz))?\/compare\/([a-z][a-z-]*)-vs-([a-z][a-z-]*)\/?$/;

// Редиректы подборок /list/[slug], которые были сняты с маршрута (слиты в
// статью блога или объединены с другой подборкой). Отдельная карта от
// blogRedirectsMap выше, потому что blogRedirectsMap матчит только
// /blog/:slug и остается внутри /blog — здесь исходный путь /list/:slug,
// а цель может быть в /blog (как ниже) или в другом /list/:slug.
// /list/[slug] генерируется только для ru (generateStaticParams в
// app/[locale]/list/[slug]/page.tsx отдает только { locale: "ru" }),
// поэтому без локале-веток en/uz, в отличие от BLOG_SLUG_PATH.
//
// 2026-11-16 (слияние /list в блог, аудит перелинковки /list): подборка
// держала 22 города хардкодом без критерия отбора (в отличие от остальных
// 13 подборок, см. комментарий у lib/lists.ts), а сам поисковый термин
// "разведка перед переездом" не похож на реальный запрос — контент
// развернут в статью-чек-лист, подборка убрана из lib/lists.ts.
const listRedirectsMap: Map<string, string> = new Map([
  ["razvedka-pered-pereezdom", "/blog/probnaya-poezdka-pered-pereezdom-chek-list-2026"],
]);
const LIST_SLUG_PATH = /^\/list\/([^/]+)\/?$/;

export default function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // R-46: явный префикс /ru (/ru, /ru/city/tbilisi) — дубль адреса без префикса.
  // next-intl отдавал на него 307, а для постоянного дубля нужен 308 (как у
  // остальных редиректов в этом файле). ru — локаль без префикса (as-needed),
  // поэтому просто снимаем /ru.
  if (pathname === "/ru" || pathname.startsWith("/ru/")) {
    const url = request.nextUrl.clone();
    url.pathname = pathname.slice(3) || "/";
    return NextResponse.redirect(url, 308);
  }

  if (BLOG_PAGE_ONE_PATH.test(pathname)) {
    const url = request.nextUrl.clone();
    url.pathname = "/blog";
    return NextResponse.redirect(url, 308);
  }

  const listMatch = pathname.match(LIST_SLUG_PATH);
  if (listMatch) {
    const target = listRedirectsMap.get(listMatch[1]);
    if (target) {
      const url = request.nextUrl.clone();
      url.pathname = target;
      // 308, не 301 — тот же выбор и то же обоснование, что у
      // blogRedirectsMap/BLOG_PAGE_ONE_PATH/COMPARE_PAIR_PATH выше в этом
      // файле: self-hosted Next.js 14.2 отдает permanentRedirect() на
      // ISR/SSG-странице как 307, а не заявленный 308/301 (код теряется
      // при кешировании) — редирект собирается вручную здесь, в middleware,
      // без этой проблемы. 308 сохраняет метод запроса и семантически
      // эквивалентен 301 для постоянного редиректа обычной GET-навигации.
      return NextResponse.redirect(url, 308);
    }
  }

  const compareMatch = pathname.match(COMPARE_PAIR_PATH);
  if (compareMatch) {
    const [, a, b] = compareMatch;
    if (a !== b && a > b) {
      const url = request.nextUrl.clone();
      url.pathname = `/compare/${b}-vs-${a}`;
      return NextResponse.redirect(url, 308);
    }
  }

  // Дубли блога — проверяем РАНЬШЕ ветки UNTRANSLATED_SECTION ниже: та тоже
  // матчит /en/blog/* и /uz/blog/* (rewrite на ru-версию ТОГО ЖЕ slug'а), но
  // для проигравшего slug'а нам нужен именно редирект на канонический slug,
  // а не rewrite на русский текст неправильного адреса.
  const blogMatch = pathname.match(BLOG_SLUG_PATH);
  if (blogMatch) {
    const [, locale, rawSlug] = blogMatch;
    // pathname у NextURL хранит сегменты percent-encoded как есть (не
    // декодирует их сам) — несколько слагов в blog-redirects.json содержат
    // не-ASCII (кириллические омоглифы, см. _comment_omoglyph_slugs_fix_2026),
    // поэтому декодируем перед лукапом в Map.
    let slug = rawSlug;
    try {
      slug = decodeURIComponent(rawSlug);
    } catch {
      // Битая percent-encoding последовательность — используем как есть,
      // лукап по Map просто не найдёт совпадения.
    }
    const canonical = blogRedirectsMap.get(slug);
    if (canonical) {
      const url = request.nextUrl.clone();
      url.pathname = blogRedirectPath(canonical, locale);
      return NextResponse.redirect(url, 308);
    }
  }

  const match = pathname.match(UNTRANSLATED_SECTION);
  if (match) {
    const url = request.nextUrl.clone();
    // /en/blog/slug → /ru/blog/slug: ровно тот внутренний путь, в который
    // next-intl сам переписывает бесперфиксный /blog/slug при as-needed.
    url.pathname = `/${routing.defaultLocale}${match[1]}`;
    return NextResponse.rewrite(url);
  }

  // /city/<slug>/trip — структурно ru-only (см. комментарий у CITY_TRIP_PATH
  // выше), проверяется ПЕРЕД CITY_COUNTRY_PATH ниже и всегда рероутит на ru
  // независимо от того, переведён ли сам город.
  const tripMatch = pathname.match(CITY_TRIP_PATH);
  if (tripMatch) {
    const url = request.nextUrl.clone();
    url.pathname = `/${routing.defaultLocale}${tripMatch[1]}`;
    return NextResponse.rewrite(url);
  }

  // /en|uz/city/<slug>(/...) и /en|uz/country/<slug>(/...) — находка
  // форензик-аудита #1: раньше рероутились на ru безусловно (были в
  // UNTRANSLATED_SECTION). Теперь — per-slug: рероут на ru только если у
  // ЭТОГО конкретного города/страны правда нет перевода в
  // config/translated-content-manifest.json. Если перевод есть — пропускаем
  // дальше, в intlMiddleware, который отрендерит настоящую en/uz-версию.
  const cityCountryMatch = pathname.match(CITY_COUNTRY_PATH);
  if (cityCountryMatch) {
    const [, locale, kind, rawSlug] = cityCountryMatch;
    let slug = rawSlug;
    try {
      slug = decodeURIComponent(rawSlug);
    } catch {
      // Битая percent-encoding — используем как есть, лукап просто не найдёт.
    }
    const kindKey = kind === "city" ? "cities" : "countries";
    const isTranslated = translatedSlugs[locale as "en" | "uz"][kindKey].has(slug);
    if (!isTranslated) {
      const url = request.nextUrl.clone();
      // /en/city/slug(/budget|/prices)? → /ru/city/slug(/budget|/prices)? —
      // отсекаем префикс локали, оставляя остальной путь как есть (та же
      // схема, что у UNTRANSLATED_SECTION выше).
      url.pathname = pathname.replace(/^\/(?:en|uz)/, `/${routing.defaultLocale}`);
      return NextResponse.rewrite(url);
    }
    // Переведено — явно отдаём intlMiddleware, не проваливаемся в общий
    // случай ниже (там то же самое, но так нагляднее порядок проверок).
    return intlMiddleware(request);
  }

  return intlMiddleware(request);
}

export const config = {
  // Пропускаем через middleware всё, КРОМЕ:
  //  - /api/*            (платежи, вебхуки ЮKassa — не локализуются)
  //  - /_next/*          (внутренние ассеты Next)
  //  - /_vercel/*
  //  - служебных SEO/метаданных-роутов в корне (sitemap, robots, manifest,
  //    apple-icon — файлы ВНЕ app/[locale]/, НЕ локализуются, иначе
  //    middleware перепишет их в /ru/... и они станут 404)
  //  - любых путей с точкой (статика: .jpg, .svg, .ico, .png, .txt ...)
  //
  // "opengraph-image" раньше тоже был в этом списке (пока файл лежал в
  // app/opengraph-image.tsx, вне [locale]) — но 2026-11 его перенесли в
  // app/[locale]/opengraph-image.tsx (чтобы og:image главной реально
  // привязался к реальному роуту, см. аудит #og-image-missing-on-home), и
  // теперь, наоборот, беспрефиксный /opengraph-image (ru) БЕЗ рерайта
  // middleware 404-ит: как и у любой другой страницы под [locale], без
  // стандартного as-needed-рерайта в /ru/opengraph-image нет совпадающего
  // маршрута. /en/opengraph-image и /uz/opengraph-image с префиксом не
  // зависят от этого исключения вовсе (никогда не матчили литерал
  // "opengraph-image" от начала пути) — ломался только беспрефиксный ru.
  matcher: [
    "/((?!api|_next|_vercel|sitemap.xml|robots.txt|manifest.webmanifest|apple-icon|.*\\..*).*)",
  ],
};
