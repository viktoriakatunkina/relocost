import { notFound } from "next/navigation";
import { canonicalCompareHref } from "@/lib/compare-index";
import { setRequestLocale } from "next-intl/server";
import { supabase, fetchWithHardTimeout, unwrapOrThrow } from "@/lib/supabase";
import { getPricesByCity } from "@/lib/prices";
import {
  getMoscowBaseline,
  cityVsMoscow,
  moscowSecondPerson,
} from "@/lib/moscow-baseline";
import { cityIn } from "@/lib/city-prepositional";
import { countryIn } from "@/lib/country-prepositional";
import { getAnchorPrices } from "@/lib/anchor-prices";
import type { City } from "@/lib/types";
import { type Locale } from "@/i18n/routing";
import { buildAlternates, buildOpenGraphDefaults, buildOgImage } from "@/lib/i18n-seo";
import { cityName, countryName } from "@/lib/i18n-content";
import { localizeCity } from "@/lib/content-i18n";
import { AnchorPrices } from "@/components/city/AnchorPrices";
import { BudgetFAQ, buildBudgetFaqItems } from "@/components/city/BudgetFAQ";
import { MonthlyBudget } from "@/components/city/MonthlyBudget";
import { Calculator } from "@/components/city/Calculator";
import { CostVsMoscow } from "@/components/city/CostVsMoscow";
import { SecondPersonSummary } from "@/components/city/SecondPersonSummary";
import { EarnEquivalent } from "@/components/city/EarnEquivalent";
import { CrossLinks } from "@/components/CrossLinks";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { Footer } from "@/components/Footer";
import { StickyBar } from "@/components/freemium/StickyBar";
import { getGlobalPurchaseCount } from "@/lib/purchase-counts";

export const revalidate = 86400;
export const dynamicParams = true;

// Точечная перелинковка с бесплатными статьями блога, которые разбирают
// бюджет ровно этого же города (2026-09-24, чистка каннибализации: см.
// config/blog-redirects.json — эти пары НЕ редиректятся, платная страница и
// бесплатная статья намеренно сосуществуют с разными углами подачи —
// платная даёт точную разбивку по 40+ категориям через калькулятор,
// бесплатная — ориентировочные цифры и контекст места/личный опыт). Раньше
// ссылка была только в одну сторону (из статьи блога на /city/{slug}) —
// здесь добавляем обратную. Список короткий и статичный (7 городов), поэтому
// захардкожен, а не вычисляется запросом к blog_posts на каждый рендер.
const BUDGET_BLOG_CROSSLINK: Record<string, string> = {
  seminyak: "seminyak-byudzhet-zhizni-2026",
  lombok: "lombok-byudzhet-zhizni-2026",
  aktau: "aktau-byudzhet-odin-para-semya-2026",
  alanya: "alanya-byudzhet-odin-para-semya-2026",
  baku: "baku-byudzhet-odin-para-semya-2026",
  malaga: "malaga-byudzhet-odin-para-semya-2026",
  minsk: "minsk-byudzhet-odin-para-semya-2026",
};

export async function generateStaticParams() {
  // 2026-10-28: аварийный флаг, см. тот же комментарий в city/[slug]/page.tsx.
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
    supabase.from("cities").select("name_ru").eq("slug", params.slug).maybeSingle(),
    `city/[slug]/budget generateMetadata(${params.slug})`,
  );
  if (!city) return {};
  // R-01: предложный падеж с предлогом («в Пекине», «на Бали»), а не
  // именительный name_ru («в Пекин»).
  const inCity = cityIn(params.slug, city.name_ru);
  return {
    title: `Бюджет семьи ${inCity} 2026 — сколько нужно денег | Relocost`,
    description: `Расходы на жизнь ${inCity} 2026: продукты, аренда, транспорт, ЖКХ. Бюджет для одного, пары и семьи с детьми. Реальные цены и сравнение с Москвой.`,
    // 2026-10-28 (SEO-аудит, находка №3): canonical указывает на родительскую
    // /city/{slug}, а не на себя. Эта страница — тонкая платная doorway-версия
    // того же контента (бесплатного тут меньше, чем на /city/{slug}), и
    // самостоятельная индексация распыляла SEO-вес вместо консолидации на
    // более полной странице. Контент и объём бесплатного доступа НЕ меняем —
    // только отдаём поисковику другой адрес как основной.
    alternates: buildAlternates(`/city/${params.slug}`, params.locale),
    openGraph: {
      // og:url совпадает с canonical (родительская /city/{slug}).
      ...buildOpenGraphDefaults(`/city/${params.slug}`, params.locale),
      title: `Бюджет ${inCity} 2026`,
      description: `Сколько нужно денег на жизнь ${inCity}: еда, аренда, транспорт, ЖКХ — для одного, пары и семьи.`,
      type: "website",
      images: [buildOgImage(`/city/${params.slug}`, params.locale, `${city.name_ru} — бюджет | Relocost`)],
    },
    twitter: {
      card: "summary_large_image",
      title: `Бюджет ${inCity} 2026`,
      description: `Сколько нужно денег на жизнь ${inCity}: еда, аренда, транспорт, ЖКХ — для одного, пары и семьи.`,
      images: [buildOgImage(`/city/${params.slug}`, params.locale, `${city.name_ru} — бюджет | Relocost`)],
    },
  };
}

export default async function CityBudgetPage(
  props: {
    params: Promise<{ locale: Locale; slug: string }>;
  }
) {
  const params = await props.params;
  setRequestLocale(params.locale);

  const city = await unwrapOrThrow(
    supabase.from("cities").select("*").eq("slug", params.slug).maybeSingle(),
    `city/[slug]/budget getCity(${params.slug})`,
  );
  if (!city) notFound();

  const c = await localizeCity(city as City, params.locale);
  const name = cityName(c, params.locale);
  const country = countryName(c, params.locale);

  const [prices, moscowBaseline, purchaseCount] = await Promise.all([
    getPricesByCity(c.id),
    getMoscowBaseline(),
    getGlobalPurchaseCount(),
  ]);

  const anchorItems = getAnchorPrices(prices);
  const moscowComparison =
    c.slug === "moscow" ? null : cityVsMoscow(prices, moscowBaseline);
  const cityPrepositional = cityIn(c.slug, c.name_ru);
  // R-01: заголовок/подзаголовки — предложный падеж на ru, «в {имя}» на en/uz.
  const inCountry =
    params.locale === "ru"
      ? countryIn(c.country_slug, c.country_ru)
      : `в ${c.country_ru}`;
  const inCity = params.locale === "ru" ? cityPrepositional : `в ${name}`;
  const moscowSecondPersonText = moscowSecondPerson(
    moscowComparison,
    cityPrepositional,
  );

  // FAQ строится из тех же чисел, что уже показаны на странице (бюджет по
  // категориям, состав семьи, сравнение с Москвой) — см. BudgetFAQ.
  // Только для ru: тексты вопросов русские, а на /en и /uz отдавать
  // русскоязычную FAQPage-разметку смысла нет.
  const faqItems =
    params.locale === "ru"
      ? buildBudgetFaqItems({
          cityIn: cityPrepositional,
          prices,
          avgDiff: moscowComparison?.avgDiff ?? null,
        })
      : [];

  return (
    <main id="main-content" tabIndex={-1} className="pb-36 md:pb-24">
      <Breadcrumbs
        items={[
          { name: "Главная", href: "/" },
          { name: country, href: `/country/${c.country_slug}` },
          { name, href: `/city/${c.slug}` },
          { name: "Бюджет на жизнь" },
        ]}
      />

      <section className="max-w-4xl mx-auto px-6 pt-12 pb-2">
        <span className="eyebrow">Расходы и бюджет</span>
        <h1 className="font-serif text-4xl md:text-6xl text-cream leading-[1.05] mt-6 mb-4">
          Бюджет для жизни {inCity} 2026
        </h1>
        <p className="text-brandy/80 text-lg max-w-2xl text-pretty">
          Сколько нужно денег одному, паре и семье с детьми — реальные расходы
          на еду, аренду, транспорт и ЖКХ.
        </p>
      </section>

      <AnchorPrices items={anchorItems} />

      <MonthlyBudget
        prices={prices}
        cityName={name}
        cityIn={inCity}
        slug={c.slug}
        purchaseCount={purchaseCount}
      />

      <Calculator slug={c.slug} prices={prices} cityName={name} cityIn={inCity} />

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
          <EarnEquivalent
            slug={c.slug}
            cityName={name}
            cityIn={inCity}
            avgDiff={moscowComparison.avgDiff}
          />
        </>
      )}

      <BudgetFAQ items={faqItems} />

      <CrossLinks
        links={[
          { href: `/city/${c.slug}`, label: `${name} — всё о городе` },
          { href: `/city/${c.slug}/prices`, label: `Все цены ${inCity}` },
          { href: `/country/${c.country_slug}`, label: `Жизнь ${inCountry}` },
          ...(c.slug !== "moscow"
            ? [{ href: canonicalCompareHref(c.slug, "moscow"), label: `${name} или Москва` }]
            : []),
          ...(BUDGET_BLOG_CROSSLINK[c.slug]
            ? [
                {
                  href: `/blog/${BUDGET_BLOG_CROSSLINK[c.slug]}`,
                  label: `Личный опыт и ориентировочные цифры: ${name}`,
                },
              ]
            : []),
          { href: "/rating", label: "Рейтинг городов" },
        ]}
      />

      <div className="pt-12 md:pt-24">
        <Footer />
      </div>

      {/* Закреплённая панель покупки. 2026-09-09: на этой подстранице её не
          было вообще, хотя оба блока выше (MonthlyBudget и Calculator) стоят
          под тем же paywall'ом «Расходы» 49 ₽, а трафик у /budget заметный —
          151 посетитель за 30 дней (16% от трафика городских страниц).
          На /city/[slug]/prices такая панель уже стоит. */}
      <StickyBar
        slug={c.slug}
        isForeign={!!c.is_foreign}
        purchaseCount={purchaseCount}
        countrySlug={c.country_slug}
        countryName={country}
        cityName={name}
      />
    </main>
  );
}
