import { notFound } from "next/navigation";
import { Link } from "@/i18n/navigation";
import { BlogStickyCta } from "@/components/blog/BlogStickyCta";
import Image from "next/image";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  cleanSeoTitle,
  coverGradient,
  displayBlogTitle,
  getCitiesByCountry,
  getCityForPost,
  getPostBySlug,
  getRelatedPostCards,
} from "@/lib/blog";
import { getPopularCities, getCitiesForTitleMatch } from "@/lib/cities";
import { matchCitiesInTitle, matchCountryInTitle, type CityMatchLite } from "@/lib/blog-city-match";
import { unsplashAuthorUrlWithUtm } from "@/lib/unsplash";
import { photoSrc, isR2Src, isUnsplashSrc } from "@/lib/photo";
import { RelatedPosts } from "@/components/blog/RelatedPosts";
import { ArticleCityData } from "@/components/blog/ArticleCityData";
import { BlogReportCTA } from "@/components/blog/BlogReportCTA";
import { ArticleInlineCTA } from "@/components/blog/ArticleInlineCTA";
import { getPricesByCity } from "@/lib/prices";
import { fetchWithHardTimeout } from "@/lib/supabase";
import type { City, Price, PriceCategory } from "@/lib/types";
import { ShareButton } from "@/components/ShareButton";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { Footer } from "@/components/Footer";
import { EmailSignupInline } from "@/components/blog/EmailSignup";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { defaultLocale, type Locale } from "@/i18n/routing";
import {
  buildRuOnlyAlternates,
  buildOpenGraphDefaults,
  buildOgImage,
} from "@/lib/i18n-seo";
import { localizeBlogPost } from "@/lib/content-i18n";
import { BLOG_TAG_FILTER, HIDDEN_BLOG_TAG } from "@/lib/blog-visibility";
import { BLOG_CANONICAL_TO_COMPARE } from "@/lib/blog-compare-canonical";
import { extractBlogFaqItems } from "@/lib/blog-faq";
import { FaqSchema } from "@/components/FaqSchema";

// 2026-10-26: было 3600. ~2650 статей × раз в час под ботами — постоянная
// нагрузка на Supabase, а статьи почти не меняются. Сутки — как у городов.
export const revalidate = 86400;
// Неизвестные slug рендерятся по первому запросу и кешируются ISR.
export const dynamicParams = true;

// 2026-10-29 (ночной прогон, находка #strip-html-comments-blog-renderer):
// content_md статей содержит служебные HTML-комментарии для редактора
// (напр. "<!-- Явный контекстный CTA -->" — найдено в 221 из 961 md-файлов
// content/blog/), а react-markdown их не вырезает — на живой странице это
// обычный видимый текст прямо в теле статьи (подтверждено на
// /blog/phuket-tipichnyy-pereezd-2026). Сами .md-файлы и content_md в
// Supabase не трогаем (источник правды — живая БД, см. CLAUDE.md) —
// вырезаем на единственном пути рендера статьи, одной правкой сразу для
// всех затронутых статей.
function stripHtmlComments(md: string): string {
  return md.replace(/<!--[\s\S]*?-->/g, "");
}

// Консолидация дублей: слабая статья отдаёт canonical на более полную версию,
// чтобы они не каннибализировали друг друга в поиске. Ключ — slug-дубль,
// значение — slug канонической (более полной) статьи.
const BLOG_CANONICAL: Record<string, string> = {
  "perevod-deneg-za-granitsu-2026": "kak-perevesti-dengi-iz-rossii-za-granitsu-2026",
};

export async function generateStaticParams() {
  // 2026-10-28: аварийный флаг, см. тот же комментарий в city/[slug]/page.tsx.
  if (process.env.EMERGENCY_SKIP_SSG === "1") return [];
  try {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !key) return [];

    // Предгенерируем только 200 новейших статей (порядок как в app/sitemap.ts,
    // который промотирует 1000 новейших — сайтмап и билд НЕ обязаны совпадать
    // 1:1, т.к. 2026-08-24 подтверждено, что рантайм ISR-фолбэк на VPS
    // реально работает: непопавшие в билд статьи из сайтмапа рендерятся
    // по первому запросу через Supabase, а не 404-ят). Раньше здесь стоял
    // limit=3000 (все статьи из сайтмапа) — это было ~40% всех страниц
    // билда и основная причина многочасовых/падающих локальных сборок.
    const res = await fetchWithHardTimeout(
      `${url}/rest/v1/blog_posts?select=slug&published=eq.true&${BLOG_TAG_FILTER}&order=created_at.desc&limit=200`,
      { apikey: key, Authorization: `Bearer ${key}` }
    );
    if (!res.ok) return [];
    const rows: { slug: string }[] = await res.json();
    // Только ru. Английских/узбекских версий статей не существует (0 переводов
    // из ~4258), и с 09.09.2026 middleware отдаёт по /en/blog/* и /uz/blog/*
    // русскую страницу через rewrite — до сегмента [locale]="en"|"uz" запрос
    // просто не доходит. Генерировать их было бы 2× лишних страниц в билде
    // (при хронических OOM на 8-ГБ сборке это ощутимо).
    return rows.map((r) => ({ locale: "ru", slug: r.slug }));
  } catch {
    return [];
  }
}

export async function generateMetadata(
  props: {
    params: Promise<{ locale: Locale; slug: string }>;
  }
) {
  const params = await props.params;
  const raw = await getPostBySlug(params.slug);
  if (!raw) return {};
  // Локализуем заголовок/seo статьи (en/uz — перевод, иначе ru-фолбэк).
  const post = await localizeBlogPost(raw, params.locale);
  const canonicalSlug = BLOG_CANONICAL[params.slug] ?? params.slug;
  // 2026-10-28 (SEO-аудит, находка №2): статьи-сравнения "город/страна A vs
  // город/страна B" каннибализируют /compare/<a>-vs-<b> — тот же интент,
  // но /compare статически сгенерирован именно под него и в title есть
  // цифра разницы в цене (выше CTR, см. compareDelta() в lib/compare.ts).
  // Статью не удаляем и не редиректим (часто длиннее/содержательнее) —
  // просто отдаём canonical на /compare. Проверяем ПЕРЕД BLOG_CANONICAL:
  // пересечений слагов между двумя картами сейчас нет, но смысл приоритета
  // тот же — compare -> более прямой match интента, чем другая блог-статья.
  const comparePair = BLOG_CANONICAL_TO_COMPARE[params.slug];
  // Посты со скрытым тегом (HIDDEN_BLOG_TAG) уже исключены из sitemap,
  // /blog-листинга и всех функций перелинковки (lib/blog.ts), но сама
  // страница оставалась index-able — часть из ~1880 таких URL (старая
  // keyword-stuffed "DN-волна") реально проиндексирована Google. 2026-09-29:
  // закрываем их от индексации явно, раз уж не показываем их нигде на сайте.
  const isHidden = raw.tag === HIDDEN_BLOG_TAG;
  // Канонический путь статьи — тот же, что уже используется для alternates
  // ниже (/compare/<pair> для статей-сравнений, иначе /blog/<slug>).
  // Используем и для og:url/og:image: для comparePair-статей изображение
  // берём с САМОЙ /compare-страницы (её собственный opengraph-image.tsx
  // точно соответствует теме, на которую указывает canonical), а не с
  // блоговского шаблона текущей статьи.
  const canonicalPath = comparePair
    ? `/compare/${comparePair}`
    : `/blog/${canonicalSlug}`;
  const ogTitle = cleanSeoTitle(post.seo_title) ?? displayBlogTitle(post.title);
  const ogDescription = post.seo_description ?? undefined;
  const ogAlt = comparePair
    ? "Relocost — сравнение стоимости жизни"
    : "Relocost блог";
  return {
    title: cleanSeoTitle(post.seo_title) ?? post.title,
    description: post.seo_description ?? undefined,
    ...(isHidden ? { robots: { index: false, follow: false } } : {}),
    // Блог не переведён ни на одну локаль: canonical всегда на русскую версию,
    // hreflang — только ru + x-default. Раньше здесь заявлялись en/uz-версии,
    // которых физически нет (это был тот же русский текст под другим URL).
    // Для статей-сравнений (comparePair) canonical ведёт на /compare — тот
    // маршрут не блоговый, поэтому строим alternates от его пути напрямую.
    alternates: buildRuOnlyAlternates(canonicalPath),
    openGraph: {
      // defaultLocale (не params.locale): блог не переведён, middleware
      // переписывает /en|uz/blog/* на /ru/blog/* до резолва [locale]
      // (см. UNTRANSLATED_SECTION в middleware.ts) — params.locale сюда
      // всегда приходит уже как "ru", но defaultLocale здесь явный и не
      // зависит от этой детали реализации middleware.
      ...buildOpenGraphDefaults(canonicalPath, defaultLocale),
      title: ogTitle,
      description: ogDescription,
      type: "article",
      publishedTime: post.created_at,
      images: [buildOgImage(canonicalPath, defaultLocale, ogAlt)],
    },
    twitter: {
      card: "summary_large_image",
      title: ogTitle,
      description: ogDescription,
      images: [buildOgImage(canonicalPath, defaultLocale, ogAlt)],
    },
  };
}

export default async function BlogPostPage(
  props0: {
    params: Promise<{ locale: Locale; slug: string }>;
  }
) {
  const params = await props0.params;
  setRequestLocale(params.locale);
  // Подписи интерфейса статьи берём из РУССКОГО каталога независимо от локали
  // в URL. Тело статьи русское всегда (переводов нет), и почти весь текст на
  // этой странице уже захардкожен по-русски («← Все статьи», «мин чтения»,
  // «обновлено»). Английские хлебные крошки над русским текстом читались как
  // баг. Штатно сюда приходит только locale=ru (middleware делает rewrite
  // /en/blog/* → /ru/blog/*), но фиксируем язык и здесь, чтобы страница не
  // зависела от того, как до неё дошёл запрос.
  const tc = await getTranslations({ locale: defaultLocale, namespace: "common" });
  const tn = await getTranslations({ locale: defaultLocale, namespace: "nav" });

  const rawPost = await getPostBySlug(params.slug);
  if (!rawPost) notFound();
  // Локализуем тело статьи (title, content_md, seo) — ниже всё рендерится из
  // этого объекта. Для ru возвращается исходный пост без изменений.
  const localizedPost = await localizeBlogPost(rawPost, params.locale);
  // stripHtmlComments() — см. комментарий у функции выше. Новый объект, а не
  // мутация localizedPost: тот может быть тем же объектом, что кэширован в
  // postMemo (lib/blog.ts) под rawPost, который используют другие читатели.
  const post = { ...localizedPost, content_md: stripHtmlComments(localizedPost.content_md) };
  const rawHasNoBinding = !post.city_id && !post.country_slug;
  const [city, relatedPosts, prices, countryCities, popularCitiesInitial, citiesForMatchInitial] = await Promise.all([
    getCityForPost(post.city_id) as Promise<City | null>,
    getRelatedPostCards(rawPost),
    post.city_id
      ? getPricesByCity(post.city_id)
      : Promise.resolve(null as Record<PriceCategory, Price[]> | null),
    // Когда статья привязана к стране, но не к конкретному городу — загружаем
    // топ городов страны, чтобы вести читателя на страницы с premium-контентом.
    (!post.city_id && post.country_slug)
      ? getCitiesByCountry(post.country_slug)
      : Promise.resolve([] as Awaited<ReturnType<typeof getCitiesByCountry>>),
    // Популярные города — крайний фолбэк для статей без страны, без города и
    // без географического упоминания в заголовке (общие практические обзоры).
    rawHasNoBinding
      ? getPopularCities(8)
      : Promise.resolve([] as Awaited<ReturnType<typeof getPopularCities>>),
    // Лёгкий список городов — только для статей БЕЗ city_id/country_slug, чтобы
    // рантайм-фолбэком угадать город/страну по заголовку (см. ниже) вместо
    // нерелевантного топ-8. Бэкафилл (scripts/backfill-blog-city-country.mjs)
    // уже разово проставил city_id/country_slug там, где заголовок называл
    // РОВНО один город/страну; сюда попадают статьи-сравнения нескольких
    // городов («Тбилиси vs Ереван») и статьи без явного совпадения вовсе.
    rawHasNoBinding
      ? getCitiesForTitleMatch()
      : Promise.resolve([] as CityMatchLite[]),
  ]);

  // Осиротевший country_slug: у статьи ПРОСТАВЛЕН country_slug, но в таблице
  // cities НЕТ ни одного города с таким country_slug (нашли аудитом 2026-09 —
  // 337 опубликованных статей ссылаются на значения вроде "kosovo", "norway",
  // "bosnia", которых нет в справочнике городов). Для CTA/читателя это
  // неотличимо от отсутствия привязки: /country/{slug} у таких значений
  // отдаёт 404 — то есть CTA технически кликабелен, но ведёт в никуда, что
  // тоже объясняет проваленную конверсию клика по CTA. Лечим тем же
  // фолбэком по заголовку, что и статьи без country_slug вовсе.
  const countryBindingBroken = !!post.country_slug && !post.city_id && countryCities.length === 0;
  const hasNoBinding = rawHasNoBinding || countryBindingBroken;
  const [popularCities, citiesForMatch] = countryBindingBroken
    ? await Promise.all([getPopularCities(8), getCitiesForTitleMatch()])
    : [popularCitiesInitial, citiesForMatchInitial];

  // Города/страна, угаданные по заголовку — используются ТОЛЬКО как источник
  // ссылок для inline/end/sticky CTA и блока «Города из этой статьи»; НЕ
  // подменяют собой `city` для sidebar/ArticleCityData (те требуют настоящей
  // привязки city_id, чтобы не выдавать догадку за официальные данные города).
  // Сопоставляем по ИСХОДНОМУ (русскому) заголовку rawPost.title, а не по
  // локализованному post.title — база городов содержит только name_ru, и на
  // en/uz локализованный заголовок совпадений не даст.
  const titleMatchedCities: CityMatchLite[] = hasNoBinding
    ? matchCitiesInTitle(rawPost.title, citiesForMatch)
    : [];
  const titleMatchedCountry = hasNoBinding && !titleMatchedCities.length
    ? matchCountryInTitle(rawPost.title, citiesForMatch)
    : null;
  const titleCountryCities = titleMatchedCountry
    ? await getCitiesByCountry(titleMatchedCountry.slug)
    : [];

  // CTA-контекст: реальная привязка города/страны в приоритете (кроме
  // осиротевшего country_slug — он в приоритет не идёт), иначе — догадка по
  // заголовку. Используется для early/mid/end/sticky CTA.
  const effectiveCountrySlug = countryBindingBroken ? null : post.country_slug;
  const ctaCity = city ?? titleMatchedCities[0] ?? null;
  const ctaCountrySlug = effectiveCountrySlug ?? (titleMatchedCities.length ? null : titleMatchedCountry?.slug ?? null);

  // Месяц пишем по-русски: подпись стоит рядом с русским «обновлено:».
  const updatedLabel = new Intl.DateTimeFormat(defaultLocale, {
    month: "long",
    year: "numeric",
  }).format(new Date(post.created_at));

  const heroCover = photoSrc(post.cover_image_url, post.cover_url, { w: 1600, q: 80 });
  const heroAuthorUrl = unsplashAuthorUrlWithUtm(post.cover_author_url);

  const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://relocost.ru").replace(/\/$/, "");
  const articleSchema = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: cleanSeoTitle(post.seo_title) ?? displayBlogTitle(post.title),
    description: post.seo_description ?? undefined,
    image: `${SITE_URL}/blog/${post.slug}/opengraph-image`,
    datePublished: post.created_at,
    // 2026-10-29 (#datemodified-real-tracking): раньше здесь всегда стоял
    // created_at — у blog_posts физически нет updated_at (миграция
    // supabase/migrations/202507060001_blog_posts_updated_at.sql существует
    // в репозитории с августа, но никогда не была применена в живой БД —
    // проверено прямым запросом к Supabase REST, колонки нет). post.updated_at
    // пока всегда undefined (optional-поле в BlogPost, см. lib/blog.ts) —
    // фолбэк на created_at сохраняет сегодняшнее поведение без регрессии,
    // а после применения той миграции в Supabase Studio dateModified
    // начнёт отражать реальную дату правки content_md автоматически.
    dateModified: post.updated_at ?? post.created_at,
    author: {
      "@type": "Organization",
      name: "Редакция Relocost",
      url: `${SITE_URL}/about`,
    },
    publisher: {
      "@type": "Organization",
      name: "Relocost",
      url: SITE_URL,
      logo: { "@type": "ImageObject", url: `${SITE_URL}/apple-icon` },
    },
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": `${SITE_URL}/blog/${post.slug}`,
    },
  };

  // GEO/AEO-правка 2026-09-29: у 438 из 1000 статей уже есть секция
  // "## Часто задаваемые вопросы"/"## FAQ" в тексте, но без FAQPage
  // JSON-LD — ни AI-движки, ни Google не могли вытащить эти пары как
  // структурированные факты для прямого ответа. Разметка добавляется по
  // тексту статьи автоматически, без правки содержимого. См. lib/blog-faq.ts.
  const blogFaqItems = extractBlogFaqItems(post.content_md);

  // Разбивка контента на 3 части для inline CTA "в процессе" чтения, а не
  // только в конце статьи: после интро (~1-2 абзаца) и в середине (~55-60%).
  // Замки/CTA внутри контента системно работают для ВСЕХ статей блога (текущих
  // и будущих, добавляемых seed-скриптами) — правится один раз здесь, а не в
  // каждом markdown-файле.
  const contentParagraphs = post.content_md.split(/\n\n+/);
  const totalParagraphs = contentParagraphs.length;

  // На короткую статью не форсируем оба CTA — только mid, чтобы не перегружать.
  const hasMidCTA = totalParagraphs > 6;
  const hasEarlyCTA = totalParagraphs >= 12;

  // Early split: сразу после интро — по первому заголовку в первых блоках
  // (интро обычно 1-3 абзаца до первого "## "), иначе фолбэк на 2 абзаца.
  const firstHeadingIdx = contentParagraphs
    .slice(0, 6)
    .findIndex((p) => /^#{2,3}\s/.test(p.trim()));
  const earlySplitAt = hasEarlyCTA
    ? Math.min(
        firstHeadingIdx > 0 ? firstHeadingIdx : 2,
        Math.max(1, totalParagraphs - 6),
      )
    : 0;

  // Mid split: ~55-60% контента, но не раньше earlySplitAt + 3 абзацев.
  const midSplitAt = hasMidCTA
    ? Math.max(
        hasEarlyCTA ? earlySplitAt + 3 : 3,
        Math.floor(totalParagraphs * 0.58),
      )
    : totalParagraphs;

  const contentIntro = hasEarlyCTA
    ? contentParagraphs.slice(0, earlySplitAt).join("\n\n")
    : "";
  const contentFirstHalf = contentParagraphs
    .slice(hasEarlyCTA ? earlySplitAt : 0, midSplitAt)
    .join("\n\n");
  const contentSecondHalf = contentParagraphs.slice(midSplitAt).join("\n\n");

  // Общий рендерер markdown для всех кусков тела статьи (интро/первая
  // половина/вторая половина) — вынесен один раз, чтобы не дублировать
  // table/img-рендереры на каждый ReactMarkdown при 3-частичном сплите.
  const markdownComponents: Components = {
    // 2026-09-22 (SEO-аудит): ~500 из 753 md-файлов в content/blog/ начинают
    // тело статьи с "# Заголовок" — без этого переопределения react-markdown
    // рендерит его как второй <h1> на странице поверх шаблонного <h1> с
    // displayTitle (см. выше). Данные не трогаем — просто понижаем уровень
    // тега при рендере, на странице остается ровно один h1.
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    h1({ node, ...props }) {
      return <h2 {...props} />;
    },
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    table({ node, ...props }) {
      // 2026-09-29 (продуктовый аудит): раньше здесь был bleed-трюк
      // (-mx-6 px-6) для визуального расширения таблицы до края экрана —
      // после фикса .prose table (min-width:600px вместо width:100%,
      // см. globals.css) это сочетание на мобильном стало приводить к
      // горизонтальному скроллу ВСЕЙ страницы вместо скролла только
      // таблицы (div растягивался вместе с ней). w-full max-w-full жёстко
      // фиксирует ширину обёртки контейнером — скроллится гарантированно
      // только то, что внутри div, независимо от ширины таблицы.
      return (
        <div className="w-full max-w-full overflow-x-auto">
          <table {...props} />
        </div>
      );
    },
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    img({ node, src, alt, title, ...props }) {
      let author: string | undefined;
      let href: string | undefined;
      if (typeof title === "string" && title.includes("::")) {
        [author, href] = title.split("::");
      }
      return (
        <span className="not-prose my-8 block">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={typeof src === "string" ? src : undefined}
            alt={alt ?? ""}
            loading="lazy"
            decoding="async"
            className="block aspect-[16/9] w-full rounded-2xl border object-cover hairline"
            {...props}
          />
          {(alt || author) && (
            <span className="mt-2.5 block text-center text-xs text-brandy/55">
              {alt}
              {author && (
                <>
                  {alt ? " · " : ""}Фото:{" "}
                  {href ? (
                    <a
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer nofollow"
                      className="underline-offset-2 hover:text-copper hover:underline"
                    >
                      {author}
                    </a>
                  ) : (
                    author
                  )}{" "}
                  / Unsplash
                </>
              )}
            </span>
          )}
        </span>
      );
    },
  };

  // Ссылка для мобильного sticky-CTA: на город статьи (реальный или угаданный
  // по заголовку — см. ctaCity выше) или на поиск.
  const mobileCTAHref = ctaCity ? `/city/${ctaCity.slug}` : `/search`;
  const mobileCTALabel = ctaCity
    ? `Рассчитайте стоимость жизни в ${ctaCity.name_ru} →`
    : "Рассчитайте стоимость переезда →";

  // h1: см. displayBlogTitle() в начале файла (та же логика, что уже
  // используется для OG/Twitter/JSON-LD ниже в generateMetadata/articleSchema
  // — не дублировать). Здесь без seo_title: для h1 нужен именно заголовок
  // статьи, а не укороченная meta-версия.
  const displayTitle = displayBlogTitle(post.title);

  return (
    <main id="main-content" tabIndex={-1} className="pb-20 md:pb-24">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleSchema) }}
      />
      <FaqSchema items={blogFaqItems} />
      <Breadcrumbs
        items={[
          { name: tc("home"), href: "/" },
          { name: tn("blog"), href: "/blog" },
          { name: displayTitle },
        ]}
      />
      <section
        className={`relative bg-gradient-to-br ${coverGradient(post.slug)} overflow-hidden`}
      >
        {heroCover && (
          <Image
            src={heroCover}
            alt={post.title}
            fill
            priority
            sizes="100vw"
            className="object-cover"
            unoptimized={isR2Src(heroCover) || isUnsplashSrc(heroCover)}
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-pine-tree via-pine-tree/55 to-pine-tree/30" />
        {post.cover_author_name && heroAuthorUrl && (
          <a
            href={heroAuthorUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="absolute bottom-3 right-4 z-10 text-[11px] text-brandy/55 hover:text-brandy transition"
          >
            Фото: {post.cover_author_name} / Unsplash
          </a>
        )}
        <div className="relative max-w-4xl mx-auto px-6 pt-12 pb-16">
          <Link
            href="/blog"
            className="inline-flex items-center gap-2 text-brandy/70 hover:text-copper text-sm mb-8 transition"
          >
            ← Все статьи
          </Link>
          <div className="flex items-center gap-2 text-brandy/70 text-xs uppercase tracking-wider mb-4">
            {post.tag && (
              post.tag === HIDDEN_BLOG_TAG ? (
                // "города" — скрытый тег (DN-карточки для CityArticles, не
                // журнал, см. lib/blog-visibility.ts). У /blog?tag=города
                // нет ни одной статьи — листинг их исключает — поэтому
                // здесь ссылку не делаем, оставляем как раньше, текстом.
                <span className="text-copper">{post.tag}</span>
              ) : (
                <Link
                  href={`/blog?tag=${encodeURIComponent(post.tag)}`}
                  className="text-copper hover:text-brandy transition"
                >
                  {post.tag}
                </Link>
              )
            )}
            {post.tag && post.read_time && <span>·</span>}
            {post.read_time && <span>{post.read_time} мин чтения</span>}
          </div>
          <h1 className="font-serif text-4xl md:text-6xl text-cream leading-[1.05] max-w-3xl mb-6">
            {displayTitle}
          </h1>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-brandy/70 text-sm mb-8">
            <Link href="/about" className="text-brandy/90 hover:text-copper transition">
              Редакция Relocost
            </Link>
            <span aria-hidden>·</span>
            <span>обновлено: {updatedLabel}</span>
          </div>
          <ShareButton
            title={post.title}
            text={post.seo_description ?? undefined}
          />
        </div>
      </section>

      <div className="max-w-6xl mx-auto px-6 pt-16 grid lg:grid-cols-[1fr_300px] gap-12">
        {/* min-w-0: без этого grid-колонка наследует min-width:auto от
            содержимого — таблица со статей (.prose table, min-width:600px,
            см. globals.css) не даёт колонке сжаться на мобильном (где
            grid-cols ещё не задан явно, lg: не сработал), и ВЕСЬ контент
            статьи (включая абзацы и CTA до/после таблицы, не только саму
            таблицу) растягивает страницу на 600px+ — горизонтальный скролл
            всей страницы вместо скролла только таблицы внутри её
            .overflow-x-auto обёртки. Найдено 2026-10-05 живым тестом
            (Playwright, 390px viewport): scrollWidth 624px vs clientWidth
            390px на статье с таблицей бюджета. Стандартная CSS-ловушка
            flex/grid-итемов: min-width по умолчанию "auto" = min-content
            содержимого, а не 0. */}
        <div className="min-w-0">
          <article
            className="prose prose-invert prose-headings:font-serif prose-headings:text-cream prose-p:text-brandy/90 prose-strong:text-cream prose-a:text-copper prose-a:no-underline hover:prose-a:underline prose-li:text-brandy/90 prose-table:text-brandy/90 prose-th:text-cream prose-hr:hairline max-w-none"
          >
            {/* Интро (до early-CTA) — только на достаточно длинных статьях */}
            {hasEarlyCTA && (
              <ReactMarkdown remarkPlugins={[remarkGfm]} components={markdownComponents}>
                {contentIntro}
              </ReactMarkdown>
            )}

            {/* Early inline CTA — сразу после интро, пока читатель ещё не долистал */}
            {hasEarlyCTA && (
              <ArticleInlineCTA
                variant="early"
                city={ctaCity}
                countrySlug={ctaCountrySlug}
              />
            )}

            {/* Первая половина контента (до mid-CTA) */}
            <ReactMarkdown remarkPlugins={[remarkGfm]} components={markdownComponents}>
              {hasMidCTA ? contentFirstHalf : post.content_md}
            </ReactMarkdown>

            {/* Mid-article inline CTA — вставляем в середину, чтобы не пропустить мобильных */}
            {hasMidCTA && (
              <ArticleInlineCTA
                variant="mid"
                city={ctaCity}
                countrySlug={ctaCountrySlug}
              />
            )}

            {/* Вторая половина контента */}
            {hasMidCTA && (
              <ReactMarkdown remarkPlugins={[remarkGfm]} components={markdownComponents}>
                {contentSecondHalf}
              </ReactMarkdown>
            )}
          </article>

          {/* End-article CTA: витрина пакетов с ценами */}
          <BlogReportCTA city={ctaCity} />

          {/* Блок городов страны: показываем когда статья о стране, но без конкретного города */}
          {!city && countryCities.length > 0 && (
            <div className="mt-10 rounded-3xl border border-copper/25 bg-surface p-6 md:p-8">
              <p className="text-brandy/60 text-xs uppercase tracking-wider mb-3">
                Города этой страны на Relocost
              </p>
              <h3 className="font-serif text-xl text-cream mb-5">
                Детальные бюджеты и гайды по переезду
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {countryCities.map((c) => (
                  <Link
                    key={c.slug}
                    href={`/city/${c.slug}`}
                    className="flex flex-col items-center gap-1.5 p-3.5 rounded-2xl bg-surface-elevated border hairline hover:border-copper/50 hover:bg-copper/5 transition text-center"
                  >
                    {c.flag_emoji && (
                      <span className="text-2xl" aria-hidden>{c.flag_emoji}</span>
                    )}
                    <span className="text-cream text-sm font-medium leading-tight">
                      {c.name_ru}
                    </span>
                    <span className="text-copper text-xs">Открыть →</span>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* Города, упомянутые в заголовке статьи (статьи-сравнения без явной
              city_id/country_slug — «Тбилиси vs Ереван» и т.п.): показываем ИХ,
              а не нерелевантный топ популярных, см. lib/blog-city-match.ts */}
          {!city && countryCities.length === 0 && titleMatchedCities.length > 0 && (
            <div className="mt-10 rounded-3xl border border-copper/25 bg-surface p-6 md:p-8">
              <p className="text-brandy/60 text-xs uppercase tracking-wider mb-3">
                Города из этой статьи
              </p>
              <h3 className="font-serif text-xl text-cream mb-5">
                Реальные цены, калькулятор бюджета и виза — по каждому городу
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {titleMatchedCities.slice(0, 8).map((c) => (
                  <Link
                    key={c.slug}
                    href={`/city/${c.slug}`}
                    className="flex flex-col items-center gap-1.5 p-3.5 rounded-2xl bg-surface-elevated border hairline hover:border-copper/50 hover:bg-copper/5 transition text-center"
                  >
                    {c.flag_emoji && (
                      <span className="text-2xl" aria-hidden>{c.flag_emoji}</span>
                    )}
                    <span className="text-cream text-sm font-medium leading-tight">
                      {c.name_ru}
                    </span>
                    <span className="text-copper text-xs">Смотреть цены →</span>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* Страна угадана по заголовку (без явного совпадения города) —
              показываем города этой страны вместо топ популярных. */}
          {!city && countryCities.length === 0 && titleMatchedCities.length === 0 && titleCountryCities.length > 0 && (
            <div className="mt-10 rounded-3xl border border-copper/25 bg-surface p-6 md:p-8">
              <p className="text-brandy/60 text-xs uppercase tracking-wider mb-3">
                Города {titleMatchedCountry?.name_ru} на Relocost
              </p>
              <h3 className="font-serif text-xl text-cream mb-5">
                Детальные бюджеты и гайды по переезду
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {titleCountryCities.map((c) => (
                  <Link
                    key={c.slug}
                    href={`/city/${c.slug}`}
                    className="flex flex-col items-center gap-1.5 p-3.5 rounded-2xl bg-surface-elevated border hairline hover:border-copper/50 hover:bg-copper/5 transition text-center"
                  >
                    {c.flag_emoji && (
                      <span className="text-2xl" aria-hidden>{c.flag_emoji}</span>
                    )}
                    <span className="text-cream text-sm font-medium leading-tight">
                      {c.name_ru}
                    </span>
                    <span className="text-copper text-xs">Открыть →</span>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* Популярные города: крайний фолбэк для общих статей без страны, без
              города и без географического упоминания в заголовке */}
          {!city && countryCities.length === 0 && titleMatchedCities.length === 0 && titleCountryCities.length === 0 && popularCities.length > 0 && (
            <div className="mt-10 rounded-3xl border border-copper/25 bg-surface p-6 md:p-8">
              <p className="text-brandy/60 text-xs uppercase tracking-wider mb-3">
                Популярные направления
              </p>
              <h3 className="font-serif text-xl text-cream mb-2">
                Узнайте стоимость жизни по городам
              </h3>
              <p className="text-brandy/70 text-sm mb-5">
                Реальные цены на аренду, еду и транспорт. Калькулятор бюджета на Ваш стиль жизни.
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {popularCities.map((c) => (
                  <Link
                    key={c.slug}
                    href={`/city/${c.slug}`}
                    className="flex flex-col items-center gap-1.5 p-3.5 rounded-2xl bg-surface-elevated border hairline hover:border-copper/50 hover:bg-copper/5 transition text-center"
                  >
                    {c.flag_emoji && (
                      <span className="text-2xl" aria-hidden>{c.flag_emoji}</span>
                    )}
                    <span className="text-cream text-sm font-medium leading-tight">
                      {c.name_ru}
                    </span>
                    <span className="text-copper text-xs">Смотреть цены →</span>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {city && prices && <ArticleCityData city={city} prices={prices} />}

          {/* Лид-магнит: чек-лист переезда на email */}
          <EmailSignupInline source={`blog-${post.slug}`} />

          <div className="mt-12 pt-6 border-t hairline text-sm text-brandy/65 space-y-2">
            <p>
              <strong className="text-cream">Как мы считаем.</strong> Цены — агрегированные
              оценки из открытых источников (Numbeo, Expatistan, курс ЦБ РФ), приведенные к
              рублям и обновляемые ежеквартально. Подробнее — на странице{" "}
              <Link href="/about" className="text-copper hover:underline">
                О проекте
              </Link>
              .
            </p>
            <p>
              Данные по визам, налогам и банкам актуальны на 2026 год и могут быстро меняться —
              проверяйте первоисточники перед решениями.
            </p>
          </div>
        </div>

        {city && (
          <aside className="lg:sticky lg:top-8 self-start">
            <div className="p-6 rounded-2xl bg-surface border hairline">
              <div className="flex items-center gap-3 mb-4">
                <span className="text-3xl" aria-hidden>
                  {city.flag_emoji}
                </span>
                <div>
                  <p className="text-brandy/60 text-xs uppercase tracking-wider">
                    Город из статьи
                  </p>
                  <h3 className="font-serif text-xl text-cream">
                    {city.name_ru}
                  </h3>
                </div>
              </div>
              <p className="text-brandy/80 text-sm mb-5 leading-relaxed">
                Откройте полный профиль города: реальные цены, калькулятор,
                виза, плюсы и минусы, отзывы переехавших.
              </p>
              <Link
                href={`/city/${city.slug}`}
                className="block w-full text-center px-5 py-3 rounded-pill bg-copper text-pine-tree font-semibold transition hover:bg-brandy"
              >
                Профиль {city.name_ru} →
              </Link>
            </div>
          </aside>
        )}
      </div>

      <RelatedPosts posts={relatedPosts} />

      <div className="pt-12 md:pt-24">
        <Footer />
      </div>

      {/* 2026-10-28 (UI/UX-аудит): здесь раньше был второй sticky-бар
          EmailSignupSticky (чек-лист, scroll-triggered) НАД денежным CTA
          ниже — вместе ~140px и конкуренция за клик на мобиле. Денежный
          CTA рендерится безусловно на каждой статье, so email-напоминание
          убрано целиком (см. components/blog/EmailSignup.tsx). Лид-магнит
          чек-листа остается доступен выше в потоке статьи — EmailSignupInline. */}

      {/* Sticky bottom CTA — только на мобиле, всегда виден. Вынесен в
          client component (BlogStickyCta), чтобы измерять свою высоту и
          писать --sticky-bar-height — иначе EmailSignupInline чуть выше по
          потоку заезжает под этот бар на мобильном (header-forms-ux-1). */}
      <BlogStickyCta href={mobileCTAHref} label={mobileCTALabel} />
    </main>
  );
}
