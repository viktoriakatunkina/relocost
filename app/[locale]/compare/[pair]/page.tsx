import { notFound, permanentRedirect } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import {
  loadCompare,
  parsePair,
  pairSlug,
  compareSummary,
  compareDelta,
  compareSecondPerson,
  compareFaq,
  relocationBudgets,
  TOP_COMPARE_SLUGS,
} from "@/lib/compare";
import {
  loadCountryCompare,
  countryCompareDelta,
  countryCompareSummary,
  countryCompareFaq,
  COUNTRY_COMPARE_PAIRS,
} from "@/lib/compare-countries";
import {
  CountryCompareHero,
  CountryCompareTable,
  CountryCompareVerdict,
  CountryCompareFacts,
  CountryCompareCities,
} from "@/components/compare/CountryCompareView";
import { countryIn } from "@/lib/country-prepositional";
import { cityIn } from "@/lib/city-prepositional";
import { CompareHero } from "@/components/compare/CompareHero";
import { CrossLinks } from "@/components/CrossLinks";
import { CompareTable } from "@/components/compare/CompareTable";
import { DATA_UPDATED_DATE } from "@/components/DataSourceBadge";
import { Verdict } from "@/components/compare/Verdict";
import { CompareDetails } from "@/components/compare/CompareDetails";
import { CompareRelocation } from "@/components/compare/CompareRelocation";
import { CompareUnlockCTA } from "@/components/compare/CompareUnlockCTA";
import { CompareBundleCTA } from "@/components/compare/CompareBundleCTA";
import { CompareBundleVerify } from "@/components/compare/CompareBundleVerify";
import { CountryCompareUnlockCTA } from "@/components/compare/CountryCompareUnlockCTA";
import { SecondPersonSummary } from "@/components/city/SecondPersonSummary";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { Footer } from "@/components/Footer";
import { type Locale } from "@/i18n/routing";
import { buildRuOnlyAlternates, buildOpenGraphDefaults, buildOgImage } from "@/lib/i18n-seo";
import { cityName } from "@/lib/i18n-content";
import { isIndexableComparePair } from "@/lib/compare-index";

export const revalidate = 86400;
// Все пары сравнения генерируются ISR при первом запросе (dynamicParams=true).
// Остальные пары догенерятся при первом запросе и закешируются (ISR).
// Параметры размножаем по локалям, чтобы ×3 не взрывало сборку — топ-пар немного.
export const dynamicParams = true;

export function generateStaticParams() {
  // Объединяем ручной список популярных городов с TOP_COMPARE_SLUGS
  // (lib/compare.ts) — тем же списком, из которого sitemap.ts строит
  // /compare/... ссылки. Без объединения часть пар из sitemap (например,
  // krasnodar-vs-sochi) не попадала в generateStaticParams и рендерилась
  // через ISR-фолбэк на VPS, где notFound() мог закешироваться на 404.
  const TOP = Array.from(
    new Set([
      "tbilisi", "yerevan", "istanbul", "belgrade", "almaty",
      "dubai", "bali", "lisbon", "barcelona", "tashkent",
      "limassol", "berlin", "prague", "budapest", "warsaw",
      "moscow", "spb", "bishkek", "baku",
      ...TOP_COMPARE_SLUGS,
    ]),
  );
  const pairs: string[] = [];
  for (let i = 0; i < TOP.length; i++) {
    for (let j = i + 1; j < TOP.length; j++) {
      pairs.push(`${TOP[i]}-vs-${TOP[j]}`);
    }
  }
  // Пары СТРАН (georgia-vs-armenia и т.п.) — тот же маршрут, но сущность
  // другая. Спрос подтвержден Яндекс.Suggest, список в lib/compare-countries.
  // Прегенерируем обе ориентации, как и для городов.
  for (const [x, y] of COUNTRY_COMPARE_PAIRS) {
    pairs.push(`${x}-vs-${y}`, `${y}-vs-${x}`);
  }
  return Array.from(new Set(pairs)).flatMap((pair) => [
    { locale: "ru", pair },
    { locale: "en", pair },
  ]);
}

export async function generateMetadata(
  props: {
    params: Promise<{ locale: Locale; pair: string }>;
  }
) {
  const params = await props.params;
  const parsed = parsePair(params.pair);
  if (!parsed) return {};
  const data = await loadCompare(parsed[0], parsed[1]);
  // Города не нашлись — пробуем прочитать пару как СТРАНЫ. Порядок важен:
  // slug'и `singapore` и `hong-kong` есть и как город, и как страна, и для них
  // должна побеждать городская трактовка (она была на сайте раньше).
  if (!data) {
    const countries = await loadCountryCompare(parsed[0], parsed[1]);
    if (!countries) return {};
    const [first, second] = [parsed[0], parsed[1]].sort();
    const delta = countryCompareDelta(countries);
    const aName = countries.a.name_ru;
    const bName = countries.b.name_ru;
    const title = delta
      ? `${delta.cheaper === "a" ? aName : bName} или ${delta.cheaper === "a" ? bName : aName}: где дешевле жить в 2026`
      : `${aName} или ${bName}: где дешевле жить в 2026`;
    const countryPairPath = `/compare/${first}-vs-${second}`;
    const countryOgDescription = `Где дешевле жить — ${aName} или ${bName}? Цены, виза, сложность переезда.`;
    return {
      title,
      // R-10: пары вне белого списка открываются людям, но не индексируются.
      ...(isIndexableComparePair(`${first}-vs-${second}`) ? {} : { robots: { index: false, follow: true } }),
      description: `Сравнение стоимости жизни ${countryIn(countries.a.slug, aName)} и ${countryIn(countries.b.slug, bName)} в 2026 году: аренда, продукты, транспорт, ЖКХ, виза и сложность переезда. Реальные цены по городам.`,
      alternates: buildRuOnlyAlternates(countryPairPath),
      openGraph: {
        ...buildOpenGraphDefaults(countryPairPath, params.locale),
        title,
        description: countryOgDescription,
        type: "article",
        images: [
          buildOgImage(countryPairPath, params.locale, "Relocost — сравнение стоимости жизни"),
        ],
      },
      twitter: {
        card: "summary_large_image",
        title,
        description: countryOgDescription,
        images: [
          buildOgImage(countryPairPath, params.locale, "Relocost — сравнение стоимости жизни"),
        ],
      },
    };
  }
  const t = await getTranslations({ locale: params.locale, namespace: "compareMeta" });
  const aName = cityName(data.a, params.locale);
  const bName = cityName(data.b, params.locale);
  // Canonical: всегда алфавитная пара. Для реверсной — указываем на алфавитную.
  const [first, second] = [parsed[0], parsed[1]].sort();
  const canonicalPair = `${first}-vs-${second}`;
  // SEO-хук с процентом: «X дешевле Y на N% — стоимость жизни 2026».
  const delta = compareDelta(data);
  // R-01: раньше было «X дешевле Y на N%» с именительным Y («Алматы дешевле
  // Белград»). После «дешевле» нужен родительный; «дешевле, чем Y» держит
  // именительный и не требует склонения 286 названий.
  const hookTitle = delta
    ? `${delta.cheaper === "a" ? aName : bName} дешевле, чем ${delta.cheaper === "a" ? bName : aName}, на ${delta.pct}% — стоимость жизни 2026`
    : t("title", { a: aName, b: bName });
  const cityPairPath = `/compare/${canonicalPair}`;
  const cityOgTitle = t("ogTitle", { a: aName, b: bName });
  const cityOgDescription = t("ogDescription", { a: aName, b: bName });
  return {
    title: hookTitle,
    // R-10: пары вне белого списка открываются людям, но не индексируются.
    ...(isIndexableComparePair(canonicalPair) ? {} : { robots: { index: false, follow: true } }),
    description: t("description", { a: aName, b: bName }),
    alternates: buildRuOnlyAlternates(cityPairPath),
    openGraph: {
      ...buildOpenGraphDefaults(cityPairPath, params.locale),
      title: cityOgTitle,
      description: cityOgDescription,
      type: "article",
      images: [
        buildOgImage(cityPairPath, params.locale, "Relocost — сравнение стоимости жизни"),
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: cityOgTitle,
      description: cityOgDescription,
      images: [
        buildOgImage(cityPairPath, params.locale, "Relocost — сравнение стоимости жизни"),
      ],
    },
  };
}

export default async function ComparePage(
  props: {
    params: Promise<{ locale: Locale; pair: string }>;
  }
) {
  const params = await props.params;
  setRequestLocale(params.locale);
  const tc = await getTranslations("common");

  const parsed = parsePair(params.pair);
  if (!parsed) notFound();
  // 2026-09-30 (SEO-аудит): reverse-дубли — /tbilisi-vs-yerevan и
  // /yerevan-vs-tbilisi оба отдавали 200 с одинаковыми данными, canonical-тег
  // уже указывал на алфавитную пару (см. generateMetadata выше), но это
  // только хинт — Google не гарантированно его слушает при живом 200 на
  // обеих версиях. 301 на алфавитную пару убирает дубль однозначно.
  // Порядок canonical (алфавитный) один и тот же для city- и country-пар,
  // поэтому редиректим ДО попытки понять, город это или страна.
  const canonicalSlug = pairSlug(...([...parsed].sort() as [string, string]));
  if (params.pair !== canonicalSlug) permanentRedirect(`/compare/${canonicalSlug}`);
  const data = await loadCompare(parsed[0], parsed[1]);
  if (!data) {
    // Пара не про города — пробуем страны (/compare/georgia-vs-armenia).
    const countries = await loadCountryCompare(parsed[0], parsed[1]);
    if (!countries) notFound();
    return (
      <CountryComparePage data={countries} homeLabel={tc("home")} compareLabel={tc("compare")} />
    );
  }

  const aName = cityName(data.a, params.locale);
  const bName = cityName(data.b, params.locale);
  const secondPersonText = compareSecondPerson(data);
  // Денежные бюджеты A/B для калькулятора переезда с составом семьи.
  const relocation = relocationBudgets(data);
  // SEO-хук «X дешевле Y на N%» для подзаголовка в зоне h1.
  const delta = compareDelta(data);
  const heroHeadline = delta
    ? `${delta.cheaper === "a" ? data.a.name_ru : data.b.name_ru} дешевле, чем ${delta.cheaper === "a" ? data.b.name_ru : data.a.name_ru}, примерно на ${delta.pct}% по базовым расходам.`
    : undefined;

  const pricesUpdatedDisplay = data.pricesUpdatedAt
    ? data.pricesUpdatedAt.split("-").reverse().join(".")
    : DATA_UPDATED_DATE;

  return (
    <main id="main-content" tabIndex={-1} className="pb-12 md:pb-24">
      <Breadcrumbs
        items={[
          { name: tc("home"), href: "/" },
          { name: tc("compare"), href: "/compare" },
          { name: `${aName} — ${bName}` },
        ]}
      />
      <CompareHero a={data.a} b={data.b} headline={heroHeadline} />
      <CompareTable a={data.a} b={data.b} lines={data.lines} updatedDate={pricesUpdatedDisplay} />
      <Verdict
        a={data.a}
        b={data.b}
        scoreA={data.scoreA}
        scoreB={data.scoreB}
      />
      {secondPersonText && (
        <section className="max-w-6xl mx-auto px-6 pt-14 md:pt-20">
          <SecondPersonSummary
            eyebrow="Что изменится для Вас"
            text={secondPersonText}
          />
        </section>
      )}
      {/* Точка покупки стоит СРАЗУ после таблицы + вердикта + «что изменится
          для Вас»: цифры уже показали разницу, решение вызревает именно здесь,
          а не в подвале страницы.
          Было (до 2026-09-09): единственный CTA — статические ссылки на
          /city/<slug>/prices в самом низу, после FAQ. То есть лишний переход
          между «захотел» и «купил» и уже вне зоны внимания.
          Стало: кнопка открывает ту же PaymentModal, что и на странице города,
          с теми же пакетами budget/bundle. Отдельного «пакета сравнения»
          сознательно не заводим. */}
      <CompareUnlockCTA
        a={{ slug: data.a.slug, name: data.a.name_ru }}
        b={{ slug: data.b.slug, name: data.b.name_ru }}
        pct={delta?.pct}
      />
      <CompareBundleCTA
        a={{ slug: data.a.slug, name: data.a.name_ru }}
        b={{ slug: data.b.slug, name: data.b.name_ru }}
      />
      <CompareBundleVerify aSlug={data.a.slug} bSlug={data.b.slug} />

      <CompareRelocation
        aName={aName}
        bName={bName}
        aIn={params.locale === "ru" ? cityIn(data.a.slug, data.a.name_ru) : undefined}
        bIn={params.locale === "ru" ? cityIn(data.b.slug, data.b.name_ru) : undefined}
        budgetA={relocation.a}
        budgetB={relocation.b}
      />
      <CompareDetails summary={compareSummary(data)} faq={compareFaq(data)} />

      <CrossLinks
        links={[
          { href: `/city/${data.a.slug}`, label: `Стоимость жизни ${cityIn(data.a.slug, data.a.name_ru)}` },
          { href: `/city/${data.b.slug}`, label: `Стоимость жизни ${cityIn(data.b.slug, data.b.name_ru)}` },
          { href: `/country/${data.a.country_slug}`, label: data.a.country_ru },
          { href: `/country/${data.b.country_slug}`, label: data.b.country_ru },
          { href: `/compare/${data.b.slug}-vs-${data.a.slug}`, label: `${data.b.name_ru} или ${data.a.name_ru}` },
          { href: "/rating", label: "Рейтинг городов по стоимости жизни" },
          { href: "/countries", label: "Все страны" },
        ]}
      />
      <div className="pt-12 md:pt-24">
        <Footer />
      </div>
    </main>
  );
}

// Страница сравнения СТРАН. Живет на том же маршруте /compare/<a>-vs-<b>:
// URL-шаблон один и тот же, а сущность выбирается по слагам (сначала города,
// потом страны). Так /compare остается единой точкой входа для запросов вида
// «X или Y», которые в Suggest есть и на уровне городов, и на уровне стран.
function CountryComparePage({
  data,
  homeLabel,
  compareLabel,
}: {
  data: Awaited<ReturnType<typeof loadCountryCompare>> & object;
  homeLabel: string;
  compareLabel: string;
}) {
  const delta = countryCompareDelta(data);
  const headline = delta
    ? `${delta.cheaper === "a" ? data.a.name_ru : data.b.name_ru} дешевле, чем ${
        delta.cheaper === "a" ? data.b.name_ru : data.a.name_ru
      }, примерно на ${delta.pct}% по базовым расходам на месяц.`
    : undefined;
  const pricesUpdatedDisplay = data.pricesUpdatedAt
    ? data.pricesUpdatedAt.split("-").reverse().join(".")
    : DATA_UPDATED_DATE;

  return (
    <main id="main-content" tabIndex={-1} className="pb-12 md:pb-24">
      <Breadcrumbs
        items={[
          { name: homeLabel, href: "/" },
          { name: compareLabel, href: "/compare" },
          { name: `${data.a.name_ru} — ${data.b.name_ru}` },
        ]}
      />
      <CountryCompareHero data={data} headline={headline} />
      <CountryCompareTable data={data} updatedDate={pricesUpdatedDisplay} />
      <CountryCompareVerdict data={data} />
      <CountryCompareCities data={data} />
      {/* CTA сразу после таблицы/вердикта/пятерки городов — момент, когда
          разница в цифрах уже видна, но «а какой конкретно город» ещё нет.
          Пакеты те же, что на /country/<slug>, отдельной цены не заводим. */}
      <CountryCompareUnlockCTA
        a={{
          slug: data.a.slug,
          name: data.a.name_ru,
          flag: data.a.flag_emoji,
          cityCount: data.a.cityCount,
          hasOverview: Boolean(data.a.content),
        }}
        b={{
          slug: data.b.slug,
          name: data.b.name_ru,
          flag: data.b.flag_emoji,
          cityCount: data.b.cityCount,
          hasOverview: Boolean(data.b.content),
        }}
        pct={delta?.pct}
      />
      <CountryCompareFacts data={data} />
      <CompareDetails
        summary={countryCompareSummary(data)}
        faq={countryCompareFaq(data)}
        title={`${data.a.name_ru} или ${data.b.name_ru} — что выбрать`}
        faqTitle={`Частые вопросы: ${data.a.name_ru} и ${data.b.name_ru}`}
      />
      <CrossLinks
        links={[
          { href: `/country/${data.a.slug}`, label: `Стоимость жизни ${countryIn(data.a.slug, data.a.name_ru)}` },
          { href: `/country/${data.b.slug}`, label: `Стоимость жизни ${countryIn(data.b.slug, data.b.name_ru)}` },
          { href: `/compare/${data.b.slug}-vs-${data.a.slug}`, label: `${data.b.name_ru} или ${data.a.name_ru}` },
          ...(data.a.cost.cheapest && data.b.cost.cheapest
            ? [
                {
                  href: `/compare/${data.a.cost.cheapest.slug}-vs-${data.b.cost.cheapest.slug}`,
                  label: `${data.a.cost.cheapest.name_ru} или ${data.b.cost.cheapest.name_ru}`,
                },
              ]
            : []),
          { href: "/countries", label: "Все страны" },
          { href: "/rating", label: "Рейтинг городов по стоимости жизни" },
        ]}
      />
      <div className="pt-12 md:pt-24">
        <Footer />
      </div>
    </main>
  );
}
