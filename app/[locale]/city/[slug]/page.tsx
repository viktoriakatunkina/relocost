import { notFound } from "next/navigation";
import { canonicalCompareHref } from "@/lib/compare-index";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { supabase, fetchWithHardTimeout, unwrapOrThrow } from "@/lib/supabase";
import { getPricesByCity, getSimilarCities } from "@/lib/prices";
import {
  getMoscowBaseline,
  cityVsMoscow,
  moscowCostIndex,
  moscowSecondPerson,
} from "@/lib/moscow-baseline";
import { cityIn, cityTo } from "@/lib/city-prepositional";
import { getPostsForCity } from "@/lib/blog";
import { CITY_CONTENT } from "@/lib/cities-content";
import { CITY_EXTRA } from "@/lib/cities-content-extra";
import type { City } from "@/lib/types";
import { type Locale } from "@/i18n/routing";
import {
  buildAlternates,
  buildRobotsForTranslation,
  buildOpenGraphDefaults,
  buildOgImage,
} from "@/lib/i18n-seo";
import { cityName, countryName } from "@/lib/i18n-content";
import {
  localizeCity,
  localizeCityContent,
  localizeCitySeo,
  translatedLocalesFor,
} from "@/lib/content-i18n";
import { CityHero } from "@/components/city/CityHero";
import { CityVerdict } from "@/components/city/CityVerdict";
import { QuickFacts } from "@/components/city/QuickFacts";
import { CitySummary } from "@/components/city/CitySummary";
import { CityAbout } from "@/components/city/CityAbout";
import { MonthlyBudget } from "@/components/city/MonthlyBudget";
import { CostVsMoscow } from "@/components/city/CostVsMoscow";
import { SecondPersonSummary } from "@/components/city/SecondPersonSummary";
import { EarnEquivalent } from "@/components/city/EarnEquivalent";
import { LivingScoreCard } from "@/components/city/LivingScoreCard";
import { QualityOfLife } from "@/components/city/QualityOfLife";
import { getCityQuality } from "@/lib/city-quality";
import { buildCityVerdictBlock } from "@/lib/city-verdict-block";
import { computeLifeScore } from "@/lib/livingScore";
import { monthlyBudgetFrom } from "@/lib/city-budget";
import { CityDistricts } from "@/components/city/CityDistricts";
import { CityWork } from "@/components/city/CityWork";
import { PhotoGallery } from "@/components/city/PhotoGallery";
import { PricesTable } from "@/components/city/PricesTable";
import { Calculator } from "@/components/city/Calculator";
import { StartupCosts } from "@/components/city/StartupCosts";
import { getVisa } from "@/lib/visa";
import { DifficultyBars } from "@/components/city/DifficultyBars";
import { BestPlaces } from "@/components/city/BestPlaces";
import { VisaSteps } from "@/components/city/VisaSteps";
import { Reviews } from "@/components/city/Reviews";
import { ProsCons } from "@/components/city/ProsCons";
import { CityReviews } from "@/components/city/CityReviews";
import {
  CityDynamicFAQ,
  buildCityFaqItems,
} from "@/components/city/CityDynamicFAQ";
import { CityPartners } from "@/components/city/CityPartners";
import { CityAnchorNav } from "@/components/city/CityAnchorNav";
import { TripTeaser } from "@/components/city/TripTeaser";
import { CITY_ROUTES } from "@/lib/city-routes";
import { DataSourceBadge, DATA_UPDATED_DATE } from "@/components/DataSourceBadge";
import { latestUpdateISO } from "@/lib/prices-updated";
import { SimilarCities } from "@/components/city/SimilarCities";
import { CityArticles } from "@/components/city/CityArticles";
import { CompareSuggestions } from "@/components/city/CompareSuggestions";
import { BadgeEmbed } from "@/components/city/BadgeEmbed";
import { CrossLinks } from "@/components/CrossLinks";
import { pickCityListCrossLink } from "@/lib/lists";
import { AnchorPrices } from "@/components/city/AnchorPrices";
import { getAnchorPrices } from "@/lib/anchor-prices";
import { cityPhotoSrc } from "@/lib/photo";
import { CrowdPriceFeed } from "@/components/CrowdPriceFeed";
import { CrowdPriceForm } from "@/components/CrowdPriceForm";
import {
  getCityCrowdPrices,
  getCityCrowdCount,
  getCrowdPricesCount,
} from "@/lib/crowd-prices";
import { getGlobalPurchaseCount } from "@/lib/purchase-counts";
import { StickyBar } from "@/components/freemium/StickyBar";
import { VerifyOnReturn } from "@/components/freemium/VerifyOnReturn";
import { Reveal } from "@/components/Reveal";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { CitySchema } from "@/components/city/CitySchema";
import { ProductSchema } from "@/components/city/ProductSchema";
import { Footer } from "@/components/Footer";
import { EmailSignupInline } from "@/components/blog/EmailSignup";
import { buildCityFaqExtra, buildCityVisaFaq, hasVisaCaveat, isVisaFaqQuestion } from "@/lib/city-faq-extra";
import { NumbeoDiff } from "@/components/city/NumbeoDiff";
import { countryIn, countryTo } from "@/lib/country-prepositional";

export const revalidate = 86400;
// Неизвестные slug рендерятся по первому запросу и кешируются ISR.
export const dynamicParams = true;

// ВСЕ города предгенерируются на билде. 2026-08-24: пробовали сузить до
// is_popular=true (~87 городов), понадеявшись на рантайм ISR-фолбэк — но
// прямая проверка боем показала, что рантайм-доступ VPS к Supabase
// НЕНАДЁЖНЫЙ под реальной нагрузкой: journalctl поймал повторяющиеся
// `AbortError: Request was aborted (timeout or manual cancellation)` на
// city/[slug]/budget при живых ISR-рендерах, а /city/thessaloniki (не в
// топе) закешировался как... главная страница сайта (!) вместо 404 или
// контента города — по всей видимости, гонка/сбой при параллельной
// ISR-генерации в момент нестабильного фетча. Это ХУЖЕ старого 404-бага:
// невидимо на мониторинге, дублирует контент под чужим URL. Поэтому —
// назад к полной предсборке для city/budget/prices (главный SEO-трафик),
// но blog (200 новейших) и compare (топ-пары) остаются урезанными —
// это менее приоритетный контент, и полная пересборка 5376 страниц
// не влезает в разумное время на этой машине. Комментарий про блок
// Akamai 8.6.x.x был неверным (Supabase — Cloudflare 104.18.x.x/172.64.x.x),
// но переменная нестабильность сети — реальна, просто по другой причине.
export async function generateStaticParams() {
  // 2026-10-28: аварийный флаг. Supabase "Unhealthy" (Free-план, Egress 560%
  // от квоты) — не сам этот запрос виснет (он под fetchWithHardTimeout), а
  // РЕНДЕР каждой из полученных страниц потом: billd стоял часами без
  // прогресса на вложенных ретраях supabase-js. EMERGENCY_SKIP_SSG=1 пропускает
  // предгенерацию совсем — при dynamicParams=true страницы дорендерятся по
  // одной при первом живом заходе (ISR), это и снимает залповую нагрузку.
  // Снять флаг на следующей обычной сборке, когда база отойдёт.
  if (process.env.EMERGENCY_SKIP_SSG === "1") return [];
  try {
    const res = await fetchWithHardTimeout(
      `${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/cities?select=slug&limit=500`,
      {
        apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        Authorization: `Bearer ${process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!}`,
      }
    );
    if (!res.ok) return [];
    const rows: { slug: string }[] = await res.json();
    return rows.flatMap((r) => [
      { locale: "ru", slug: r.slug },
      { locale: "en", slug: r.slug },
      { locale: "uz", slug: r.slug },
    ]);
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
  const city = await unwrapOrThrow(
    supabase
      .from("cities")
      .select("id, name_ru, seo_title, seo_description")
      .eq("slug", params.slug)
      .maybeSingle(),
    `city/[slug] generateMetadata(${params.slug})`,
  );
  if (!city) return {};
  // Локализуем seo_title/description (en/uz берут перевод, иначе ru-фолбэк).
  const seo = await localizeCitySeo(
    { seo_title: city.seo_title, seo_description: city.seo_description },
    params.slug,
    params.locale,
  );

  // ВАЖНО: сюда НЕ дописывается «Индекс качества жизни: X/100 (Y)».
  // До 2026-09-07 суффикс приклеивался к каждому description: он раздувал
  // мета до 184–194 символов (выдача обрезает на ~160 — хвост терялся),
  // а у городов с неполными данными в сниппет попадало «8/100 (F)»
  // (Торонто) или «13/100 (F)» (Джакарта) — читается как поломка сайта,
  // а не как преимущество. Сам блок «Индекс качества жизни» на странице
  // остаётся — здесь речь только про мета-тег.
  const description = seo.seo_description ?? undefined;
  const translatedLocales = await translatedLocalesFor("cities", params.slug);

  return {
    title: seo.seo_title,
    description,
    // hreflang только на локали, где перевод города РЕАЛЬНО есть
    // (content/i18n/{locale}/cities/{slug}.json). Раньше перечислялись все
    // три языка безусловно — для узбекского это было ложью почти всегда
    // (переведено 3 города), поисковик шёл по заявленной uz-версии и получал
    // русский текст. Если текущая локаль непереведённая, canonical уходит
    // на русскую версию — см. lib/i18n-seo.ts.
    alternates: buildAlternates(`/city/${params.slug}`, params.locale, {
      translatedLocales,
    }),
    // Непереведённая локаль (сайтмап её и так не включает — см.
    // translatedLocalesFor) получает noindex: без этого URL наследовал
    // index:true от корневого layout и отдавал в индекс дубль русского
    // текста. См. lib/i18n-seo.ts.
    robots: buildRobotsForTranslation(params.locale, translatedLocales),
    openGraph: {
      // Профиль города — это не статья. Богатые данные (Place/TouristDestination,
      // гео, цены) отдаём через JSON-LD в <CitySchema>/<ProductSchema>.
      ...buildOpenGraphDefaults(`/city/${params.slug}`, params.locale),
      title: seo.seo_title ?? undefined,
      description,
      type: "website",
      // images — явно (см. lib/i18n-seo.ts/buildOgImage): автоматическая
      // файловая конвенция (opengraph-image.tsx в этом же сегменте) строит
      // URL с литеральным /ru/-префиксом, который 307-редиректит.
      images: [
        buildOgImage(
          `/city/${params.slug}`,
          params.locale,
          "Relocost — стоимость жизни в городе",
        ),
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: seo.seo_title ?? undefined,
      description,
      images: [
        buildOgImage(
          `/city/${params.slug}`,
          params.locale,
          "Relocost — стоимость жизни в городе",
        ),
      ],
    },
  };
}

export default async function CityPage(
  props: {
    params: Promise<{ locale: Locale; slug: string }>;
  }
) {
  const params = await props.params;
  setRequestLocale(params.locale);
  const tc = await getTranslations("common");
  const tCity = await getTranslations("city");
  const tScore = await getTranslations("livingScore");
  const tVerdict = await getTranslations("cityVerdict");

  const city = await unwrapOrThrow(
    supabase.from("cities").select("*").eq("slug", params.slug).maybeSingle(),
    `city/[slug] getCity(${params.slug})`,
  );
  if (!city) notFound();
  // Локализуем текстовые DB-поля города (intro_text, climate, language, …).
  // Для ru возвращается исходный объект без изменений.
  const c = await localizeCity(city as City, params.locale);
  const name = cityName(c, params.locale);
  const country = countryName(c, params.locale);

  // Локализуем контент города (плюсы/минусы, места, виза, FAQ, отзывы) —
  // компоненты получают уже переведённый CityContent, их код не меняется.
  // Базовый контент + расширенные блоки флагманов (районы/работа/описание).
  const baseContent = CITY_CONTENT[c.slug]
    ? { ...CITY_CONTENT[c.slug], ...CITY_EXTRA[c.slug] }
    : undefined;
  const content = await localizeCityContent(baseContent, c.slug, params.locale);
  const [
    prices,
    similar,
    articles,
    moscowBaseline,
    crowdPrices,
    crowdCount,
    purchaseCount,
    siteCrowdCount,
  ] = await Promise.all([
    getPricesByCity(c.id),
    getSimilarCities(c, 4),
    getPostsForCity(c.id, c.country_slug, 3),
    getMoscowBaseline(),
    getCityCrowdPrices(c.slug, 3),
    getCityCrowdCount(c.slug),
    getGlobalPurchaseCount(),
    // Сайт-вайд агрегат — фолбэк для пустых по этому городу (см. ниже,
    // блок «Оцените цены»): нейтральная формулировка вместо пугающего
    // city-specific нуля, которая обесценивала бы цифры на странице.
    getCrowdPricesCount(),
  ]);
  const anchorItems = getAnchorPrices(prices);
  // R-21: дата «Обновлено» и dateModified — по самой свежей строке цен города.
  const pricesUpdatedAt = latestUpdateISO(Object.values(prices).flat());
  // Дата для подписей таблиц цен («Обновлено …»): по данным БД, иначе фолбэк-константа.
  const pricesUpdatedDisplay = pricesUpdatedAt
    ? pricesUpdatedAt.split("-").reverse().join(".")
    : DATA_UPDATED_DATE;
  // Сравнение с Москвой показываем всем городам, кроме самой Москвы.
  const moscowComparison =
    c.slug === "moscow" ? null : cityVsMoscow(prices, moscowBaseline);
  // Числовой индекс цен (Москва = 100) для заметного бейджа в шапке города.
  // Сама Москва — ровно 100; города без сравнения — без индекса (null).
  const cityCostIndex =
    c.slug === "moscow"
      ? 100
      : moscowComparison
        ? moscowCostIndex(moscowComparison.avgDiff)
        : null;
  // Фраза «от 2-го лица» по сравнению с Москвой (собирается на сервере).
  const moscowSecondPersonText = moscowSecondPerson(
    moscowComparison,
    cityIn(c.slug, c.name_ru),
  );

  // Падежи города для динамического FAQ (предложный/винительный с предлогом,
  // «в Кракове» / «в Тирану») — только на ru, где склонение вообще имеет
  // значение; на en/uz используем локализованное имя как есть без падежа.
  const faqCases =
    params.locale === "ru"
      ? { cityIn: cityIn(c.slug, c.name_ru), cityTo: cityTo(c.slug, c.name_ru) }
      : { cityIn: name, cityTo: name };

  // R-01: предложный падеж С ПРЕДЛОГОМ для заголовков блоков («Работа в Пекине»,
  // «Жизнь на Бали») — вместо именительного «Работа в Пекин». На en/uz тексты
  // блоков остаются прежними («в {имя}»).
  const inCity = params.locale === "ru" ? cityIn(c.slug, c.name_ru) : `в ${name}`;

  // Месячный бюджет «от» из цен страницы — для оценки «для переезда» (LivingScore).
  const { min_rent, monthly_from } = monthlyBudgetFrom(
    Object.values(prices).flat(),
  );
  const cityForScore = { ...c, min_rent, monthly_from };

  // Условная ссылка на релевантную подборку /list/* (аудит перелинковки,
  // 2026-11-16) — по бюджету или побережью, см. lib/lists.ts.
  const listCrossLink = pickCityListCrossLink({ slug: c.slug, monthly_from });

  // Индекс качества жизни (новый блок LivingScoreCard).
  const cityQuality = getCityQuality(c.slug);
  const allPricesList = Object.values(prices).flat();
  // Тизер и пункт навигации «Маршруты на день» — только для 6 городов с
  // контентом (lib/city-routes.ts) и только на ru: страница /trip не
  // переведена (осознанно, см. app/[locale]/city/[slug]/trip/page.tsx).
  const hasTrip = params.locale === "ru" && !!CITY_ROUTES[c.slug];
  const lifeScoreResult = computeLifeScore(cityForScore, cityQuality, allPricesList);
  // Блок «Плюсы, минусы, для кого» — собирается из числовых данных города.
  const verdictBlock = buildCityVerdictBlock(c as City, {
    eyebrow:              tVerdict("eyebrow"),
    title:                tVerdict("title"),
    prosCheapHousing:     tVerdict("prosCheapHousing"),
    prosCheapLife:        tVerdict("prosCheapLife"),
    prosVisuFree:         tVerdict("prosVisuFree"),
    prosMildClimate:      tVerdict("prosMildClimate"),
    prosHighSafety:       tVerdict("prosHighSafety"),
    prosGoodMedicine:     tVerdict("prosGoodMedicine"),
    prosHighQualityLife:  tVerdict("prosHighQualityLife"),
    prosGoodTransport:    tVerdict("prosGoodTransport"),
    prosCleanEcology:     tVerdict("prosCleanEcology"),
    consExpensiveHousing: tVerdict("consExpensiveHousing"),
    consExpensiveLife:    tVerdict("consExpensiveLife"),
    consVisaNeeded:       tVerdict("consVisaNeeded"),
    consLanguageBarrier:  tVerdict("consLanguageBarrier"),
    consHarshClimate:     tVerdict("consHarshClimate"),
    consLowSafety:        tVerdict("consLowSafety"),
    consPoorEcology:      tVerdict("consPoorEcology"),
    consPoorMedicine:     tVerdict("consPoorMedicine"),
    consLittleData:       tVerdict("consLittleData"),
    audienceFreelancers:  tVerdict("audienceFreelancers"),
    audienceFamilies:     tVerdict("audienceFamilies"),
    audiencePensioners:   tVerdict("audiencePensioners"),
    audienceStudents:     tVerdict("audienceStudents"),
    audienceBudget:       tVerdict("audienceBudget"),
    audienceNomads:       tVerdict("audienceNomads"),
    audienceSafety:       tVerdict("audienceSafety"),
    phraseTemplate:       tVerdict("phraseTemplate"),
    advantageCheap:       tVerdict("advantageCheap"),
    advantageSafe:        tVerdict("advantageSafe"),
    advantageClimate:     tVerdict("advantageClimate"),
    advantageQuality:     tVerdict("advantageQuality"),
    advantageEasy:        tVerdict("advantageEasy"),
  }, name, { min_rent, monthly_from, quality: cityQuality });

  // Локализованные строки для LivingScoreCard — собираем на сервере, передаём пропсом.
  const livingScoreT = {
    eyebrow: tScore("eyebrow"),
    title: tScore("title"),
    subtitle: tScore("subtitle"),
    totalLabel: tScore("totalLabel"),
    availableCategories: tScore("availableCategories"),
    noData: tScore("noData"),
    footer: tScore("footer"),
    ratingLink: tScore("ratingLink"),
    categories: {
      housing: tScore("categories.housing"),
      cost: tScore("categories.cost"),
      safety: tScore("categories.safety"),
      life: tScore("categories.life"),
      transport: tScore("categories.transport"),
      climate: tScore("categories.climate"),
    },
    grades: {
      gradeA: tScore("grades.gradeA"),
      gradeB: tScore("grades.gradeB"),
      gradeC: tScore("grades.gradeC"),
      gradeD: tScore("grades.gradeD"),
      gradeF: tScore("grades.gradeF"),
    },
  };

  // FAQPage для города — ОДНА разметка на странице (см. комментарий в
  // components/FaqSchema.tsx: Google учитывает только первый блок FAQPage,
  // второй теряется для выдачи), собранная из трёх источников:
  // 1) ручные 6 вопросов CITY_CONTENT.faq (lib/cities-content.ts) — до
  //    2026-11-16 никогда не рендерились на странице (CityFAQ.tsx был
  //    мёртвым кодом, не импортировался), хотя содержат конкретные
  //    проверенные цифры по каждому городу — GEO/AEO-аудит нашёл это как
  //    причину «бедного» FAQPage (всего 2 вопроса вместо 6-7);
  // 2) 2 динамических вопроса buildCityFaqItems (что входит в стоимость /
  //    как переехать);
  // 3) вопросы визы (lib/visa.ts, для любого зарубежного города с источником),
  //    валюты и языка (lib/city-faq-extra.ts, только с CITY_CONTENT),
  //    только ru. Дедуп по тексту вопроса и отсечение пустых — на случай
  //    совпадения формулировок между источниками.
  // R-22: ровно ОДИН вопрос «нужна ли виза» на город. Приоритет — ответ из
  // lib/visa.ts (статус + источник + дата проверки). Если он есть, ручные
  // вопросы этого типа CITY_CONTENT.faq не выводим (раньше у Ниццы, Майами,
  // Лиссабона было два); если у страны нет сверенного источника — остается
  // первый ручной вопрос этого типа, остальные отбрасываются. Остальные
  // визовые вопросы (тип визы, nomad, стоимость) не затрагиваются.
  const visaFaqFromData =
    params.locale === "ru" ? buildCityVisaFaq(c, faqCases) : [];
  const manualFaqAll = (content?.faq ?? []).map((f) => ({ q: f.question, a: f.answer }));
  const firstManualVisaIdx = manualFaqAll.findIndex((f) => isVisaFaqQuestion(f.q));
  const manualFaq = manualFaqAll.filter(
    (f, i) =>
      !isVisaFaqQuestion(f.q) ||
      (visaFaqFromData.length === 0 && i === firstManualVisaIdx),
  );
  const cityFaqItemsRaw = [
    ...manualFaq,
    ...buildCityFaqItems(
      name,
      c.is_foreign,
      prices,
      monthly_from,
      {
        faqQ1: tCity("faqQ1"),
        faqA1: tCity("faqA1"),
        faqQ2: tCity("faqQ2"),
        faqA2: tCity("faqA2"),
        faqQ3: tCity("faqQ3"),
        faqA3Cheap: tCity("faqA3Cheap"),
        faqA3Avg: tCity("faqA3Avg"),
        faqA3Exp: tCity("faqA3Exp"),
        faqQ4: tCity("faqQ4"),
        faqA4: tCity("faqA4"),
        faqQ5: tCity("faqQ5"),
        faqA5Foreign: tCity("faqA5Foreign"),
        faqA5Russia: tCity("faqA5Russia"),
      },
      faqCases,
      params.locale,
    ),
    ...visaFaqFromData,
    ...(content && params.locale === "ru"
      ? buildCityFaqExtra(c, content, faqCases)
      : []),
  ];
  const seenFaqQuestions = new Set<string>();
  const cityFaqItems = cityFaqItemsRaw.filter((it) => {
    const q = it.q.trim();
    const a = it.a.trim();
    if (!q || !a || seenFaqQuestions.has(q)) return false;
    seenFaqQuestions.add(q);
    return true;
  });

  return (
    <main id="main-content" tabIndex={-1} className="pb-36 md:pb-24">
      <CitySchema city={c} pricesUpdatedAt={pricesUpdatedAt} />
      <ProductSchema city={c} />
      <Breadcrumbs
        items={[
          { name: tc("home"), href: "/" },
          { name: country, href: `/country/${c.country_slug}` },
          { name },
        ]}
      />
      <CityHero city={c} />

      <div className="max-w-6xl mx-auto px-6 pt-3 pb-1">
        <DataSourceBadge
          updatedLabel={tCity("dataUpdated")}
          sourceLabel={tCity("dataSource")}
          updatedAt={pricesUpdatedAt}
        />
      </div>

      <QuickFacts city={c} costIndex={cityCostIndex} />
      <CityAnchorNav
        isForeign={c.is_foreign}
        tripHref={hasTrip ? `/city/${c.slug}/trip` : undefined}
      />

      {lifeScoreResult.availableCount > 0 && (
        <Reveal>
          <LivingScoreCard
            result={lifeScoreResult}
            cityName={name}
            t={livingScoreT}
          />
        </Reveal>
      )}

      {verdictBlock.hasEnoughData && (
        <Reveal>
          <CityVerdict
            block={verdictBlock}
            t={{
              eyebrow:       tVerdict("eyebrow"),
              title:         tVerdict("title"),
              prosTitle:     tVerdict("prosTitle"),
              consTitle:     tVerdict("consTitle"),
              audienceTitle: tVerdict("audienceTitle"),
            }}
          />
        </Reveal>
      )}

      <AnchorPrices items={anchorItems} updatedDate={pricesUpdatedDisplay} />

      <Reveal>
        <CitySummary city={c} content={content} />
      </Reveal>

      {content?.intro_long && (
        <Reveal>
          <CityAbout cityName={name} cityIn={inCity} text={content.intro_long} />
        </Reveal>
      )}

      <PhotoGallery
        cityName={name}
        gallery={c.gallery}
        unsplashUrl={c.image_url ?? c.unsplash_url}
        authorName={c.unsplash_author_name}
        authorUrl={c.unsplash_author_url}
      />

      {/* Бесплатная визуальная выжимка бюджета — не оборачиваем в Reveal,
          чтобы цифры были в SSR-HTML (видны без JS, важно для SEO). */}
      <MonthlyBudget
        prices={prices}
        cityName={name}
        cityIn={inCity}
        slug={c.slug}
        purchaseCount={purchaseCount}
        costIndex={c.slug === "moscow" ? null : cityCostIndex}
        updatedDate={pricesUpdatedDisplay}
      />

      <Reveal>
        <Calculator slug={c.slug} prices={prices} cityName={name} cityIn={inCity} />
      </Reveal>

      <Reveal>
        <PricesTable prices={prices} slug={c.slug} updatedDate={pricesUpdatedDisplay} />
      </Reveal>

      {/* Стартовые расходы (разово, на переезд) — сразу после PricesTable,
          последней в денежной зоне MonthlyBudget→Calculator→PricesTable:
          та же пара CTA пакета "budget", отдельного пейволла не заводит (см.
          комментарий ниже про то, почему тизер /trip не разрывает эту зону). */}
      <Reveal>
        <StartupCosts
          prices={prices}
          cityName={name}
          cityIn={inCity}
          slug={c.slug}
          countrySlug={c.country_slug}
          visaFree={getVisa(c).status === "visa_free"}
        />
      </Reveal>

      {/* Тизер «Маршрутов на день» стоит СРАЗУ после денежной зоны
          (MonthlyBudget → Calculator → PricesTable), а не в самом низу рядом
          с BestPlaces, как было до 2026-09-09.
          Причина: в старой позиции тизер оказывался на ~62% высоты страницы
          (~27000px), и за 30 дней фича собрала 0 переходов — на мобильном
          (67% трафика) до неё просто не долистывают.
          Почему именно здесь, а не между Calculator и PricesTable: эти два
          блока — пара CTA одного пакета "budget", разрывать их ссылкой на
          другой раздел значит уводить пользователя из воронки покупки.
          А сразу после них человек уже увидел все цифры и максимально готов
          к «а что там вообще делать» — это и есть /trip (пакет "places"). */}
      {hasTrip && (
        <Reveal>
          <TripTeaser slug={c.slug} cityName={name} />
        </Reveal>
      )}

      <Reveal>
        <QualityOfLife cityName={name} cityIn={inCity} data={getCityQuality(c.slug)} />
      </Reveal>

      {moscowComparison && (
        <>
          <CostVsMoscow cityName={name} comparison={moscowComparison} />
          {moscowSecondPersonText && (
            <section className="max-w-4xl mx-auto px-6 pt-6">
              <SecondPersonSummary
                eyebrow="Что это значит для Вас"
                text={moscowSecondPersonText}
              />
            </section>
          )}
          <Reveal>
            <EarnEquivalent slug={c.slug} cityName={name} cityIn={inCity} avgDiff={moscowComparison.avgDiff} />
          </Reveal>
        </>
      )}

      {params.locale === "ru" && (
        <Reveal>
          <NumbeoDiff
            cityIn={faqCases.cityIn}
            cityTo={faqCases.cityTo}
            visaLine={
              c.is_foreign
                ? hasVisaCaveat(c.country_slug)
                  ? `Условия въезда ${countryTo(c.country_slug, c.country_ru)} для граждан России недавно менялись или требуют разрешения заранее — актуальные правила и дату проверки смотрите в разделе «Виза»; Numbeo визовых условий не показывает вовсе.`
                  : getVisa(c).status === "visa_free"
                  ? `${faqCases.cityIn[0].toUpperCase()}${faqCases.cityIn.slice(1)} виза заранее не нужна: ${countryIn(c.country_slug, c.country_ru)} для граждан России действует въезд без предварительно оформленной визы — Numbeo таких деталей не показывает вовсе.`
                  : `Для переезда ${faqCases.cityTo} россиянам нужна виза заранее — мы прямо об этом пишем на странице и в разделе «Виза», в отличие от Numbeo, где визовых условий нет.`
                : null
            }
          />
        </Reveal>
      )}

      {content && (
        <Reveal>
          <DifficultyBars breakdown={content.difficulty_breakdown} />
        </Reveal>
      )}

      {content?.work && (
        <Reveal>
          <CityWork cityName={name} cityIn={inCity} work={content.work} />
        </Reveal>
      )}

      {content && (
        <Reveal>
          <BestPlaces
            slug={c.slug}
            places={content.best_places}
            purchaseCount={purchaseCount}
            cityName={name}
          />
        </Reveal>
      )}

      {content?.districts && (
        <Reveal>
          <CityDistricts districts={content.districts} />
        </Reveal>
      )}

      {content && (
        <Reveal>
          <VisaSteps
            slug={c.slug}
            isForeign={c.is_foreign}
            steps={content.visa_steps}
          />
        </Reveal>
      )}

      {c.is_foreign && (
        <Reveal>
          <CityPartners />
        </Reveal>
      )}

      {content?.pros?.length && content?.cons?.length ? (
        <ProsCons
          pros={content.pros}
          cons={content.cons}
          eyebrow={tCity("prosConsEyebrow")}
          title={tCity("prosConsTitle")}
          prosTitle={tCity("prosColTitle")}
          consTitle={tCity("consColTitle")}
        />
      ) : null}

      {content && (
        <Reveal>
          <Reviews
            slug={c.slug}
            isForeign={c.is_foreign}
            reviews={content.reviews}
          />
        </Reveal>
      )}

      <Reveal>
        <CityReviews city={c.slug} />
      </Reveal>

      <Reveal>
        <section className="max-w-6xl mx-auto px-6 pt-14 md:pt-20">
          <span className="eyebrow">Сообщество</span>
          <div className="flex items-end justify-between mt-6 mb-6 gap-4 flex-wrap">
            <h2 className="font-serif text-3xl md:text-5xl text-cream">
              Оцените цены {inCity}
            </h2>
            {/* Для городов без своих оценок раньше было «Будьте первым» —
                это читалось как «цифры на странице взяты с потолка,
                добавьте нормальные сами» и подрывало доверие к цифрам
                выше. Вместо city-specific нуля — молчание (ничего не
                утверждаем) либо, если есть данные, нейтральный сайт-вайд
                агрегат («N цен от сообщества Relocost»), без намёка на
                пустоту именно этого города. */}
            {crowdCount > 0 ? (
              <p className="text-brandy/65 text-sm">
                {`${crowdCount} ${crowdCount === 1 ? "оценка" : crowdCount < 5 ? "оценки" : "оценок"} от сообщества`}
              </p>
            ) : siteCrowdCount > 0 ? (
              <p className="text-brandy/65 text-sm">
                {`Сообщество Relocost уже добавило ${siteCrowdCount} ${siteCrowdCount === 1 ? "цену" : siteCrowdCount < 5 ? "цены" : "цен"} по разным городам`}
              </p>
            ) : null}
          </div>
          {crowdPrices.length > 0 && (
            <div className="mb-6">
              <CrowdPriceFeed citySlug={c.slug} initialPrices={crowdPrices} />
            </div>
          )}
          <CrowdPriceForm citySlug={c.slug} />
        </section>
      </Reveal>

      <Reveal>
        <CityDynamicFAQ
          items={cityFaqItems}
          eyebrow={tCity("faqEyebrow")}
          title={tCity("faqTitle")
            .replace("{cityIn}", faqCases.cityIn)
            .replace("{city}", name)}
        />
      </Reveal>

      <Reveal>
        <CityArticles
          posts={articles}
          cityName={name}
          fallbackPhoto={cityPhotoSrc(c.slug, c.image_url, c.unsplash_url, { w: 720, q: 80 })}
        />
      </Reveal>

      <CrossLinks
        links={[
          { href: `/city/${c.slug}/budget`, label: `Бюджет семьи ${cityIn(c.slug, c.name_ru)}` },
          { href: `/city/${c.slug}/prices`, label: `Цены ${cityIn(c.slug, c.name_ru)} 2026` },
          { href: `/country/${c.country_slug}`, label: params.locale === "ru" ? `Жизнь ${countryIn(c.country_slug, c.country_ru)}` : `Жизнь в ${c.country_ru}` },
          ...(c.slug !== "moscow"
            ? [
                {
                  href: canonicalCompareHref(c.slug, "moscow"),
                  label: `${c.name_ru} или Москва`,
                },
              ]
            : []),
          { href: "/rating", label: "Рейтинг городов по стоимости" },
          ...(listCrossLink ? [listCrossLink] : []),
          { href: "/countries", label: "Все страны" },
          { href: "/search", label: "Подобрать город" },
        ]}
      />
      <Reveal>
        <SimilarCities cities={similar} isForeign={c.is_foreign} />
      </Reveal>

      <Reveal>
        <CompareSuggestions current={c} candidates={similar} />
      </Reveal>

      <Reveal>
        <BadgeEmbed slug={c.slug} cityName={name} cityIn={inCity} />
      </Reveal>

      {/* Чек-лист переезда. 2026-09-24: маркетинговый аудит нашёл, что эта
          форма стояла только на самых "холодных" страницах блога — здесь, на
          профиле города, человек уже смотрел калькулятор и цены пакетов, то
          есть теплее. 2026-10-13: убрано обещание "на почту" — реальной
          отправки нет, чек-лист открыт на сайте сразу (см. EmailSignup.tsx). */}
      <Reveal>
        <section className="max-w-4xl mx-auto px-6 pt-14 md:pt-20">
          <EmailSignupInline
            source={`city-${c.slug}`}
            variant={c.country_slug === "russia" ? "russia" : "foreign"}
            title={
              params.locale === "ru"
                ? `Чек-лист переезда ${cityTo(c.slug, c.name_ru)}`
                : undefined
            }
            description={
              params.locale === "ru"
                ? `Документы, жильё, деньги и первые недели ${cityIn(c.slug, c.name_ru)} — всё по шагам, бесплатно.`
                : undefined
            }
          />
        </section>
      </Reveal>

      <div className="pt-12 md:pt-24">
        <Footer />
      </div>

      <StickyBar
        slug={c.slug}
        isForeign={c.is_foreign}
        purchaseCount={purchaseCount}
        countrySlug={c.country_slug}
        countryName={country}
        cityName={name}
      />
      <VerifyOnReturn slug={c.slug} />
    </main>
  );
}
