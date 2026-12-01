import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { fetchWithHardTimeout } from "@/lib/supabase";
import {
  COUNTRY_CONTENT,
  COUNTRY_NAMES_GENITIVE,
  COUNTRY_NAMES_RU,
} from "@/lib/countries-content";
import {
  getCitiesInCountry,
  getCountryMeta,
} from "@/lib/countries";
import { CountryHero } from "@/components/country/CountryHero";
import { CountryCostOfLiving } from "@/components/country/CountryCostOfLiving";
import { countryComparePartners } from "@/lib/compare-countries";
import { COUNTRY_NAMES_RU as COUNTRY_RU_FALLBACK } from "@/lib/countries-content";
import { getCountryCost } from "@/lib/country-cost";
import {
  countryCostFaq,
  countryCostHook,
  countryCostSummary,
} from "@/lib/country-cost-text";
import { CountryVerdict } from "@/components/country/CountryVerdict";
import { CountryFAQ, buildCountryFaqItems } from "@/components/country/CountryFAQ";
import {
  CountryDynamicFAQ,
  buildCountryDynamicFaqItems,
} from "@/components/country/CountryDynamicFAQ";
import { FaqSchema } from "@/components/FaqSchema";
import { DataSourceBadge, DATA_UPDATED_DATE } from "@/components/DataSourceBadge";
import { ProsCons } from "@/components/city/ProsCons";
import { buildCountryVerdictBlock } from "@/lib/city-verdict-block";
import { getCityQuality } from "@/lib/city-quality";
import { CountryArticles } from "@/components/country/CountryArticles";
import { getPostsForCountry } from "@/lib/blog";
import { CityCard } from "@/components/CityCard";
import { LockedCities, FREE_COUNT } from "@/components/country/LockedCities";
import { LockedCountryFacts } from "@/components/country/LockedCountryFacts";
import { CountryStickyBar } from "@/components/freemium/CountryStickyBar";
import { VerifyOnReturn } from "@/components/freemium/VerifyOnReturn";
import { CrossLinks } from "@/components/CrossLinks";
import { pickCountryListCrossLink } from "@/lib/lists";
import { CountryLegal } from "@/components/country/CountryLegal";
import { getVisa, getVisaSource } from "@/lib/visa";
import { NumbeoDiff } from "@/components/city/NumbeoDiff";
import { TrueSizeMap } from "@/components/country/TrueSizeMap";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { Footer } from "@/components/Footer";
import { EmailSignupInline } from "@/components/blog/EmailSignup";
import { defaultLocale, type Locale } from "@/i18n/routing";
import {
  buildAlternates,
  buildRobotsForTranslation,
  buildOpenGraphDefaults,
  buildOgImage,
} from "@/lib/i18n-seo";
import { localizeCountryContent, translatedLocalesFor } from "@/lib/content-i18n";
import { countryName as localizedCountryName } from "@/lib/i18n-content";
import {
  countryIn,
  countryTo,
  countryOf,
  countryAccusative,
} from "@/lib/country-prepositional";

export const revalidate = 86400;
export const dynamicParams = true;

// Список стран берем из реальных данных (cities.country_slug), а не из
// статического словаря COUNTRY_NAMES_RU — тот содержит только 46 записей
// (нужен для локализованных названий/fallback), а стран с городами в БД
// фактически ~80 (то же самое множество, что app/sitemap.ts строит из
// cities). Раньше расхождение (46 vs 80) означало, что 34 страны не
// предгенерировались и рендерились через ISR-фолбэк на VPS.
export async function generateStaticParams() {
  // 2026-10-28: аварийный флаг, см. тот же комментарий в city/[slug]/page.tsx.
  if (process.env.EMERGENCY_SKIP_SSG === "1") return [];
  try {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !key) return [];
    const res = await fetchWithHardTimeout(
      `${url}/rest/v1/cities?select=country_slug&limit=1000`,
      { apikey: key, Authorization: `Bearer ${key}` }
    );
    if (!res.ok) return [];
    const rows: { country_slug: string | null }[] = await res.json();
    const slugs = Array.from(
      new Set(rows.map((r) => r.country_slug).filter((s): s is string => !!s)),
    );
    return slugs.flatMap((slug) => [
      { locale: "ru", slug },
      { locale: "en", slug },
      { locale: "uz", slug },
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
  const t = await getTranslations({
    locale: params.locale,
    namespace: "country",
  });
  const meta = await getCountryMeta(params.slug);
  // Раньше здесь стояло `if (!COUNTRY_NAMES_RU[slug]) return {}` — а в этом
  // справочнике всего 46 стран из 80 в каталоге. В результате 34 страницы
  // стран (Франция, Германия, Италия, США, Польша, Япония, Канада…) отдавали
  // не свой title/description, а общий фолбэк лейаута «Relocost —
  // калькулятор стоимости жизни…»: ноль уникальных мета на весь кластер
  // (проверено на проде 2026-09-07). Имя страны есть в БД для всех 80, его и
  // берем; справочник остается вторым фолбэком.
  const name = meta
    ? localizedCountryName(meta, params.locale)
    : COUNTRY_NAMES_RU[params.slug];
  if (!name) return {};
  // Русские шаблоны ждут винительный падеж ВМЕСТЕ с предлогом («Переезд
  // {country}» + «в Грузию»/«на Кипр»), потому что предлог тоже зависит от
  // страны. До 2026-09-07 подставлялось имя в именительном — на всех 80
  // страницах стран в title стояло «Переезд в Грузия». Для en/uz склонений
  // нет, у них свои шаблоны с собственными предлогами.
  const nameTo = params.locale === defaultLocale ? countryTo(params.slug, name) : name;
  const translatedLocales = await translatedLocalesFor("countries", params.slug);
  return {
    title: t("metaTitle", { country: nameTo }),
    description: t("metaDescription", { country: nameTo }),
    // hreflang только на локали с реальным переводом страны
    // (content/i18n/{locale}/countries/{slug}.json): en — 25 стран, uz — 3.
    // Для остальных /en и /uz были дублем русского текста.
    alternates: buildAlternates(`/country/${params.slug}`, params.locale, {
      translatedLocales,
    }),
    // Непереведённая локаль наследовала index:true от корневого layout —
    // краулер мог утащить дубль русского текста в индекс даже без сайтмапа.
    // См. lib/i18n-seo.ts.
    robots: buildRobotsForTranslation(params.locale, translatedLocales),
    openGraph: {
      ...buildOpenGraphDefaults(`/country/${params.slug}`, params.locale),
      title: t("ogTitle", { country: nameTo }),
      description: t("ogDescription", { country: nameTo }),
      type: "website",
      images: [
        buildOgImage(
          `/country/${params.slug}`,
          params.locale,
          "Relocost — стоимость жизни в стране",
        ),
      ],
    },
    // Раньше twitter здесь вообще не задавался — страница целиком наследовала
    // generic title/description с главной (layout.tsx), а og:image при этом
    // был свой (автоподстановка файловой конвенции срабатывает по twitter и
    // openGraph независимо, см. lib/i18n-seo.ts): twitter:title/description
    // не совпадали с og:title/description на одной и той же странице.
    twitter: {
      card: "summary_large_image",
      title: t("ogTitle", { country: nameTo }),
      description: t("ogDescription", { country: nameTo }),
      images: [
        buildOgImage(
          `/country/${params.slug}`,
          params.locale,
          "Relocost — стоимость жизни в стране",
        ),
      ],
    },
  };
}

export default async function CountryPage(
  props: {
    params: Promise<{ locale: Locale; slug: string }>;
  }
) {
  const params = await props.params;
  setRequestLocale(params.locale);
  const [tc, t, tVerdict] = await Promise.all([
    getTranslations("common"),
    getTranslations("country"),
    getTranslations("countryVerdict"),
  ]);

  const [meta, cities, rawContent, cost] = await Promise.all([
    getCountryMeta(params.slug),
    getCitiesInCountry(params.slug),
    Promise.resolve(COUNTRY_CONTENT[params.slug] ?? null),
    // Агрегат стоимости жизни по стране — под главный запрос кластера
    // «стоимость жизни в <стране> 2026». Считается из тех же цен, что и
    // бюджеты городов, поэтому цифры страны и городов не расходятся.
    getCountryCost(params.slug),
  ]);
  if (!meta) notFound();

  // Статьи блога о стране/ее городах — перелинковка страна → блог.
  const countryPosts = await getPostsForCountry(
    params.slug,
    cities.map((c) => c.id),
  );

  // Локализуем текстовые поля страны (intro, климат, менталитет, язык, виза).
  // Для ru возвращается исходный объект. hero_gradient/difficulty не текст —
  // не переводятся.
  const content = await localizeCountryContent(
    rawContent,
    params.slug,
    params.locale,
  );

  // Локализованное имя страны (Фаза 1): en → country_en, ru/uz → country_ru.
  const countryName = localizedCountryName(meta, params.locale);
  // Для русского заголовка «Города ...» нужен родительный падеж; для en/uz
  // склонения нет — берем локализованное имя в именительном.
  // Родительный падеж берем из полной таблицы падежей (80 стран), а
  // COUNTRY_NAMES_GENITIVE оставляем вторым фолбэком: в нем только 46 записей,
  // и для остальных 34 стран заголовок выходил «Города Германия».
  const countryNameInCities =
    params.locale === defaultLocale
      ? countryOf(params.slug, COUNTRY_NAMES_GENITIVE[params.slug] ?? countryName)
      : countryName;
  // Падежи для FAQ (они же уезжают в schema.org FAQPage — там кривой падеж
  // виден и в выдаче): «Какой климат в Грузии?» — предложный, «вопросы про
  // Грузию» — винительный без предлога, «переезд в Грузию» — с предлогом.
  const isRu = params.locale === defaultLocale;
  const countryWhere = isRu ? countryIn(params.slug, countryName) : countryName;
  const countryWhereTo = isRu ? countryTo(params.slug, countryName) : countryName;
  const countryAcc = isRu ? countryAccusative(params.slug, countryName) : countryName;
  // Пары сравнения стран, куда входит текущая страна. Названия оппонентов
  // берем из справочника COUNTRY_NAMES_RU, а недостающие — из падежной
  // таблицы (она покрывает все 80 слагов каталога).
  const comparePartners = countryComparePartners(params.slug).map((p) => ({
    pair: p.pair,
    otherName: COUNTRY_RU_FALLBACK[p.other] ?? countryOf(p.other, p.other),
  }));
  const gradient =
    content?.hero_gradient ?? "from-kombu-green/60 via-pine-tree to-pine-tree";

  // CTA «рассчитать точный бюджет для <город>» внутри CountryCostOfLiving —
  // SEO-аудит 2026-11-16 (102 страницы /country/*, 49 с трафиком за 60 дней,
  // 0 package_click и 0 payment_success за весь период). Цифры бюджета на
  // странице страны уже были (блок ниже существует с 2026-09-08), но
  // единственным переходом к городу, где есть сам платный калькулятор,
  // была строка в таблице «по городам» или карточка города — без явного
  // призыва к действию. cost.cheapest — самый доступный город страны с
  // ПОЛНЫМ набором категорий цен (см. lib/country-cost.ts), поэтому цифра
  // честная. Если такого города нет (у ~10% стран ни один город не имеет
  // всех 4 категорий), берём популярный/первый город страны без цифры —
  // лучше нейтральный текст, чем выдуманная цена.
  const ctaCity = cost?.cheapest
    ? { slug: cost.cheapest.slug, name: cost.cheapest.name_ru, monthly: cost.cheapest.monthly }
    : cities.length > 0
      ? {
          slug: (cities.find((c) => c.is_popular) ?? cities[0]).slug,
          name: (cities.find((c) => c.is_popular) ?? cities[0]).name_ru,
          monthly: undefined,
        }
      : null;

  // Агрегируем quality-данные городов страны для блока вердикта.
  const qualityList = cities.map((c) => getCityQuality(c.slug)).filter(Boolean);
  const avgQuality = (key: keyof NonNullable<ReturnType<typeof getCityQuality>>) => {
    const vals = qualityList.map((q) => q![key]) as number[];
    return vals.length > 0 ? vals.reduce((a, b) => a + b, 0) / vals.length : null;
  };
  const BUDGET_CHEAP = 60_000;
  const hasCheapCities = cities.some((c) => (c.min_rent ?? 0) > 0 && (c.min_rent ?? 0) < BUDGET_CHEAP);

  const countryVerdictBlock = buildCountryVerdictBlock(
    {
      countrySlug:        params.slug,
      countryName,
      isForeignCountry:   meta.is_foreign,
      difficulty_overall: content?.difficulty_overall ?? 3,
      hasCheapCities,
      avgSafety:          avgQuality("safety"),
      avgClimate:         avgQuality("climate_comfort"),
      avgMedicine:        avgQuality("medicine"),
      cityCount:          cities.length,
    },
    {
      eyebrow:             tVerdict("eyebrow"),
      title:               tVerdict("title"),
      prosVisuFree:        tVerdict("prosVisuFree"),
      prosPopular:         tVerdict("prosPopular"),
      prosMildClimate:     tVerdict("prosMildClimate"),
      prosHighSafety:      tVerdict("prosHighSafety"),
      prosGoodMedicine:    tVerdict("prosGoodMedicine"),
      prosCheapCities:     tVerdict("prosCheapCities"),
      consVisaNeeded:      tVerdict("consVisaNeeded"),
      consHighDifficulty:  tVerdict("consHighDifficulty"),
      consLanguageBarrier: tVerdict("consLanguageBarrier"),
      consHarshClimate:    tVerdict("consHarshClimate"),
      consLittleData:      tVerdict("consLittleData"),
      audienceFreelancers: tVerdict("audienceFreelancers"),
      audienceFamilies:    tVerdict("audienceFamilies"),
      audiencePensioners:  tVerdict("audiencePensioners"),
      audienceBudget:      tVerdict("audienceBudget"),
      audienceNomads:      tVerdict("audienceNomads"),
      phraseTemplate:      tVerdict("phraseTemplate"),
      advantageEasy:       tVerdict("advantageEasy"),
      advantagePopular:    tVerdict("advantagePopular"),
      advantageSafe:       tVerdict("advantageSafe"),
      advantageClimate:    tVerdict("advantageClimate"),
    },
  );

  // Вопросы обеих FAQ-секций страницы. Показываем их в двух разных блоках
  // (ручной FAQ по стране + автоFAQ по городам), но schema.org FAQPage
  // отдаем ОДНУ на всю страницу — иначе Google учитывает только первую
  // разметку, а вопросы второй секции для выдачи пропадают.
  const faqItems = content
    ? buildCountryFaqItems(content, {
        visa: t("faqVisa", { country: countryWhereTo }),
        climate: t("faqClimate", { country: countryWhere }),
        language: t("faqLanguage", { country: countryWhere }),
        mentality: t("faqMentality", { country: countryWhere }),
      })
    : [];
  // FAQ по деньгам — из чисел агрегата. Идут первыми в schema.org FAQPage:
  // это самые частотные вопросы кластера («сколько стоит жить в», «хватит ли
  // N рублей»), и в разметке они должны стоять раньше визовых.
  const costFaqItems =
    cost && isRu ? countryCostFaq(cost, params.slug, countryName) : [];
  const dynFaqItems = buildCountryDynamicFaqItems(params.slug, countryName, cities, {
    dynFaqQ1: t("dynFaqQ1"),
    dynFaqA1: t("dynFaqA1"),
    dynFaqQ2: t("dynFaqQ2"),
    dynFaqA2: t("dynFaqA2"),
    dynFaqQ3: t("dynFaqQ3"),
    dynFaqA3: t("dynFaqA3"),
    dynFaqQ4: t("dynFaqQ4"),
    dynFaqA4: t("dynFaqA4"),
    dynFaqQ5: t("dynFaqQ5"),
    dynFaqA5: t("dynFaqA5"),
  });
  // Дедуп ВИДИМОГО контента (UI-аудит 2026-10-28): dynFaqItems[0..1]
  // (стоимость жизни / самый дешевый город) пересекаются по смыслу
  // с costFaqItems и faqItems, которые читатель уже видел в секции CountryFAQ
  // выше — там ответы точнее (реальные цифры агрегата и visa_note конкретной
  // страны), а здесь шаблонная формулировка-дубль без новых данных.
  // R-23: schema.org FAQPage (FaqSchema ниже) получает ТОТ ЖЕ отфильтрованный
  // список, что и видимый блок: разметка не должна содержать вопросов, которых
  // нет в DOM. Прячем дубль из рендера <CountryDynamicFAQ>, и только когда более полная
  // версия на странице реально есть: для ~47 стран без ручного контента
  // (COUNTRY_CONTENT) или без isRu-агрегата costFaqItems/faqItems пустые,
  // и тогда все 5 вопросов dynFaqItems остаются единственным источником.
  const dynFaqHideCost = costFaqItems.length > 0; // дублируют costFaqItems[0] и [3]
  const dynFaqVisibleItems = dynFaqItems.filter((_, i) => {
    if ((i === 0 || i === 1) && dynFaqHideCost) return false;
    return true;
  });

  // Дата в подписи таблицы совпадает с бейджем: по данным БД, иначе константа.
  const pricesUpdatedDisplay = cost?.pricesUpdatedAt
    ? cost.pricesUpdatedAt.split("-").reverse().join(".")
    : DATA_UPDATED_DATE;

  return (
    <main id="main-content" tabIndex={-1} className="pb-36 md:pb-24">
      {/* R-23: в JSON-LD уходит ровно то, что видно в DOM (CountryFAQ +
          CountryDynamicFAQ). Раньше сюда шел полный dynFaqItems, и 3 вопроса
          были в разметке, но скрыты из рендера. */}
      <FaqSchema items={[...costFaqItems, ...faqItems, ...dynFaqVisibleItems]} />
      <Breadcrumbs
        items={[
          { name: tc("home"), href: "/" },
          { name: countryName },
        ]}
      />
      <CountryHero
        countryRu={countryName}
        flagEmoji={meta.flag_emoji}
        gradient={gradient}
        backHomeLabel={t("backHome")}
        eyebrowLabel={t("eyebrow")}
        citiesCountLabel={t("citiesInCatalog", { count: cities.length })}
      />

      <div className="max-w-6xl mx-auto px-6 pt-3 pb-1">
        <DataSourceBadge
          updatedLabel={t("dataUpdated")}
          sourceLabel={t("dataSource")}
          updatedAt={cost?.pricesUpdatedAt}
        />
      </div>

      {(content || cost) && (
        <section className="max-w-4xl mx-auto px-6 pt-10 md:pt-16">
          {/* Хук с главной цифрой — прямой ответ на «сколько стоит жить в X».
              Стоит ПЕРЕД описательным интро: до этого лид страницы говорил про
              климат и менталитет, а не про деньги, ради которых сюда приходят. */}
          {cost && isRu && (
            <p className="text-cream text-lg md:text-xl leading-relaxed font-medium mb-4">
              {countryCostHook(cost, params.slug, countryName)}
            </p>
          )}
          {content && (
            <p className="text-brandy/90 text-lg md:text-xl leading-relaxed">
              {content.intro}
            </p>
          )}
        </section>
      )}

      {cost && (
        <CountryCostOfLiving
          cost={cost}
          updatedDate={pricesUpdatedDisplay}
          summary={isRu ? countryCostSummary(cost, params.slug, countryName) : []}
          labels={{
            title: t("costTitle", { country: countryWhere }),
            subtitle: t("costSubtitle"),
            colBudget: t("costColBudget"),
            colEconomy: t("costColEconomy"),
            colComfort: t("costColComfort"),
            rowSolo: t("costRowSolo"),
            rowCouple: t("costRowCouple"),
            rowFamily: t("costRowFamily"),
            categoriesTitle: t("costCategoriesTitle"),
            colCategory: t("costColCategory"),
            colMedian: t("costColMedian"),
            colCities: t("costColCities"),
            byCityTitle: t("costByCityTitle", { country: countryNameInCities }),
            colCity: t("costColCity"),
            colRent: t("costColRent"),
            colMonthly: t("costColMonthly"),
            methodTitle: t("costMethodTitle"),
            method: t("costMethod"),
            costNoteTitle: t("costNoteTitle"),
          }}
          costNote={isRu ? content?.cost_note : undefined}
          cta={
            isRu && ctaCity
              ? { citySlug: ctaCity.slug, cityName: ctaCity.name, monthly: ctaCity.monthly }
              : undefined
          }
        />
      )}

      <section className="max-w-6xl mx-auto px-6 pt-10 md:pt-16 overflow-hidden md:overflow-visible">
        <h2 className="font-serif text-3xl md:text-4xl text-cream mb-8">
          {t("citiesIn", { country: countryNameInCities })}
        </h2>
        {cities.length === 0 ? (
          <p className="text-brandy/70">{t("citiesEmpty")}</p>
        ) : cities.length <= FREE_COUNT ? (
          <>
            {/* 2026-10-28 (аудит воронки): было захардкожено `<= 3`, а внутри
                LockedCities бесплатными считались первые FREE_COUNT=5 — на
                странах ровно с 4-5 городами это рендерило LockedCities с
                ПУСТЫМ locked-массивом (ничего реально не скрыто). Теперь
                одно число отовсюду. Если городов не больше FREE_COUNT —
                показываем все бесплатно */}
            <div className="flex overflow-x-auto gap-4 snap-x snap-mandatory scrollbar-none pb-2 -mx-4 sm:-mx-6 px-4 sm:px-6 scroll-px-4 sm:scroll-px-6 md:hidden">
              {cities.map((c, i) => (
                <div key={c.id} className="shrink-0 w-[78vw] max-w-[320px] snap-start">
                  <CityCard city={c} index={i} />
                </div>
              ))}
            </div>
            <div className="hidden md:grid md:grid-cols-2 lg:grid-cols-3 gap-5">
              {cities.map((c, i) => (
                <CityCard key={c.id} city={c} index={i} />
              ))}
            </div>
          </>
        ) : (
          <LockedCities slug={params.slug} cities={cities} countryName={countryName} />
        )}
      </section>

      {content && (
        <section className="max-w-6xl mx-auto px-6 pt-12 md:pt-20">
          <h2 className="font-serif text-3xl md:text-4xl text-cream mb-8">
            {t("aboutTitle")}
          </h2>
          {/* Первые 2 факта — бесплатно, остальные — за paywall country_overview */}
          {(() => {
            const optionals = [
              content.residency_note ? { key: "residency", title: t("factResidency"), text: content.residency_note } : null,
              content.taxes_note     ? { key: "taxes",     title: t("factTaxes"),     text: content.taxes_note }     : null,
              content.best_time      ? { key: "bestTime",  title: t("factBestTime"),  text: content.best_time }      : null,
            ].filter(Boolean) as { key: string; title: string; text: string }[];
            const lastIsOrphan = optionals.length % 2 !== 0;
            const allFacts = [
              { key: "climate",   title: t("factClimate"),   text: content.climate,       accent: false, wide: false },
              { key: "mentality", title: t("factMentality"), text: content.mentality,     accent: false, wide: false },
              { key: "language",  title: t("factLanguage"),  text: content.language_note, accent: false, wide: false },
              { key: "visa",      title: t("factVisa"),      text: content.visa_note,     accent: true,  wide: false },
              ...optionals.map((o, i) => ({
                key: o.key,
                title: o.title,
                text: o.text,
                accent: false,
                wide: lastIsOrphan && i === optionals.length - 1,
              })),
            ];
            return (
              <LockedCountryFacts
                slug={params.slug}
                facts={allFacts}
                countryName={countryName}
              />
            );
          })()}
        </section>
      )}

      {content?.pros?.length && content?.cons?.length ? (
        <ProsCons
          pros={content.pros}
          cons={content.cons}
          eyebrow={t("prosConsEyebrow")}
          title={t("prosConsTitle")}
          prosTitle={t("prosColTitle")}
          consTitle={t("consColTitle")}
        />
      ) : null}

      {content && (
        <section className="max-w-6xl mx-auto px-6 pt-12 md:pt-20">
          <h2 className="font-serif text-3xl md:text-4xl text-cream mb-3">
            {t("difficultyTitle")}
          </h2>
          <p className="text-brandy/70 mb-6">{t("difficultySubtitle")}</p>
          <div className="flex items-center gap-3 max-w-md">
            {[1, 2, 3, 4, 5].map((n) => (
              <div
                key={n}
                className={`h-3 flex-1 rounded-full ${
                  n <= content.difficulty_overall
                    ? content.difficulty_overall <= 2
                      ? "bg-emerald-400/80"
                      : content.difficulty_overall === 3
                      ? "bg-amber-400/80"
                      : "bg-copper"
                    : "bg-surface-elevated"
                }`}
              />
            ))}
            <span className="text-cream tabular-nums ml-3 whitespace-nowrap">
              {content.difficulty_overall}/5
            </span>
          </div>
        </section>
      )}

      {countryVerdictBlock.hasEnoughData && (
        <CountryVerdict
          block={countryVerdictBlock}
          t={{
            eyebrow:       tVerdict("eyebrow"),
            title:         tVerdict("title"),
            prosTitle:     tVerdict("prosTitle"),
            consTitle:     tVerdict("consTitle"),
            audienceTitle: tVerdict("audienceTitle"),
          }}
        />
      )}

      <TrueSizeMap
        countrySlug={params.slug}
        countryName={countryName}
        locale={params.locale}
        titleRu={t("trueSizeTitle")}
        titleEn={t("trueSizeTitle")}
      />

      {isRu && (
        <NumbeoDiff
          cityIn={countryWhere}
          cityTo={countryWhereTo}
          visaLine={
            meta.is_foreign && params.slug !== "russia"
              ? getVisa({ country_slug: params.slug }).status === "visa_free"
                ? `Виза заранее не нужна: ${countryWhere} для граждан России действует въезд без предварительно оформленной визы — Numbeo таких деталей не показывает вовсе.`
                : `Для переезда ${countryWhereTo} россиянам нужна виза заранее — мы прямо пишем об этом на странице, в отличие от Numbeo, где визовых условий нет.`
              : null
          }
        />
      )}

      <CountryFAQ
        items={[...costFaqItems, ...faqItems]}
        eyebrow={t("faqEyebrow")}
        title={t("faqTitle", { country: countryAcc })}
      />

      {content && (
        <CountryLegal
          countryName={countryName}
          visa={content.visa_note}
          residency={content.residency_note}
          taxes={content.taxes_note}
          visaSource={getVisaSource(params.slug)}
        />
      )}

      <CountryDynamicFAQ
        items={dynFaqVisibleItems}
        eyebrow={t("dynFaqEyebrow")}
        title={t("dynFaqTitle", { country: countryWhereTo })}
      />

      <CountryArticles
        posts={countryPosts}
        title={t("articlesTitle", { country: countryName })}
      />

      <CrossLinks
        links={[
          // Сравнения СТРАН с участием этой страны — единственный внутренний
          // путь к /compare/<a>-vs-<b> на уровне стран (спрос «X или Y»
          // подтвержден Яндекс.Suggest, см. lib/compare-countries).
          ...comparePartners.map((p) => ({
            href: `/compare/${p.pair}`,
            label: `${countryName} или ${p.otherName}`,
          })),
          { href: "/rating", label: "Рейтинг городов по стоимости" },
          ...(() => {
            const link = pickCountryListCrossLink(params.slug);
            return link ? [link] : [];
          })(),
          { href: "/countries", label: "Все страны" },
          { href: "/search", label: "Подобрать город" },
          ...(cities.length >= 2
            ? [
                {
                  href: `/compare/${cities[0].slug}-vs-${cities[1].slug}`,
                  label: `${cities[0].name_ru} или ${cities[1].name_ru}`,
                },
              ]
            : []),
        ]}
      />

      {/* Чек-лист переезда. 2026-09-24: маркетинговый аудит нашёл, что форма
          стояла только на страницах блога — здесь, на профиле страны,
          человек уже видел цены и панель пакетов, то есть теплее.
          2026-10-13: убрано обещание "на почту" — реальной отправки нет,
          чек-лист открыт на сайте сразу (см. EmailSignup.tsx). */}
      <section className="max-w-4xl mx-auto px-6 pt-10 md:pt-16">
        <EmailSignupInline
          source={`country-${params.slug}`}
          title={isRu ? `Чек-лист переезда ${countryWhereTo}` : undefined}
          description={
            isRu
              ? `Документы, визы, деньги и первые недели ${countryWhere} — всё по шагам, бесплатно.`
              : undefined
          }
        />
      </section>

      <div className="pt-12 md:pt-24">
        <Footer />
      </div>

      {/* Разблокировка после возврата с ЮKassa. 2026-09-09: на страницах
          стран этого компонента не было вовсе — покупатель возвращался с
          оплаты и не видел открытого контента. */}
      <VerifyOnReturn slug={params.slug} kind="country" />

      {/* Paywall-панель.
          Было: `cities.length > 3` — то есть на странах с 3 и меньше городами
          (Грузия, например) закреплённого CTA не было вообще, хотя пакет
          «Обзор» 29 ₽ там продаётся: блок фактов о стране всё равно под
          замком (LockedCountryFacts). Единственной точкой покупки оставалась
          одна инлайн-кнопка на 33% глубины страницы.
          Стало: панель показываем, если на этой странице реально есть что
          покупать. `country_cities` продаётся только там, где есть скрытые
          города, `country_overview` — везде, где есть блок «о стране».
          2026-10-28 (аудит воронки): порог синхронизирован с FREE_COUNT из
          LockedCities — раньше `cities.length > 3` отдельно от FREE_COUNT=5
          означало, что на 11 странах ровно с 4-5 городами (Кипр, Шри-Ланка,
          Сербия и др.) country_cities продавался за 99 ₽, хотя скрытых
          городов там физически не было — покупатель платил за ничего. */}
      {(cities.length > FREE_COUNT || Boolean(content)) && (
        <CountryStickyBar
          slug={params.slug}
          packages={
            cities.length > FREE_COUNT
              ? ["country_cities", "country_overview"]
              : ["country_overview"]
          }
          countryName={countryName}
          cities={cities}
        />
      )}
    </main>
  );
}

