import { getTranslations, setRequestLocale } from "next-intl/server";
import { SearchClient } from "@/components/search/SearchClient";
import { ToolsCrossNote } from "@/components/ToolsCrossNote";
import { getCitiesWithBudget } from "@/lib/city-budget";
import { Footer } from "@/components/Footer";
import { type Locale } from "@/i18n/routing";
import { localizedUrl, buildOpenGraphDefaults, buildOgImage } from "@/lib/i18n-seo";
import { getSiteStats } from "@/lib/site-stats";

export const revalidate = 86400;

export function generateStaticParams() {
  return [{ locale: "ru" }, { locale: "en" }, { locale: "uz" }];
}

export async function generateMetadata(
  props: {
    params: Promise<{ locale: Locale }>;
  }
) {
  const params = await props.params;
  const { cityCount, countryCount } = await getSiteStats();
  return {
    title: "Поиск города для переезда — Россия и зарубежье | Relocost",
    description: `Найдите город по бюджету, климату и визе для россиян: ${cityCount} направлений в ${countryCount} странах с реальными ценами на аренду, еду и транспорт и оценкой сложности переезда.`,
    // Индексируем: это ценная страница-агрегатор всех направлений. Фильтры —
    // клиентское состояние (не параметры URL), поэтому thin-content вариантов
    // с параметрами не возникает; canonical ведёт на чистый /search.
    robots: { index: true, follow: true },
    alternates: { canonical: localizedUrl("/search", params.locale) },
    openGraph: {
      ...buildOpenGraphDefaults("/search", params.locale),
      title: "Поиск города для переезда — Relocost",
      description: `Найдите город по бюджету, климату и визе: ${cityCount} направлений в ${countryCount} странах.`,
      type: "website",
      images: [buildOgImage("/search", params.locale, "Relocost — поиск города для переезда")],
    },
    twitter: {
      card: "summary_large_image",
      title: "Поиск города для переезда — Relocost",
      description: `Найдите город по бюджету, климату и визе: ${cityCount} направлений в ${countryCount} странах.`,
      images: [buildOgImage("/search", params.locale, "Relocost — поиск города для переезда")],
    },
  };
}

export default async function SearchPage(
  props: {
    params: Promise<{ locale: Locale }>;
  }
) {
  const params = await props.params;
  setRequestLocale(params.locale);
  const t = await getTranslations("searchPage");
  const [cities, { cityCount, countryCount }] = await Promise.all([
    getCitiesWithBudget(),
    getSiteStats(),
  ]);

  return (
    <main id="main-content" tabIndex={-1} className="pb-12 md:pb-24">
      <section className="max-w-6xl mx-auto px-6 pt-12 pb-12">
        <p className="text-copper uppercase text-sm tracking-wider mb-4">
          {t("eyebrow")}
        </p>
        <h1 className="font-serif text-4xl sm:text-5xl md:text-6xl text-cream leading-[1.05] mb-6">
          {t("title")}
        </h1>
        <p className="text-brandy/80 text-lg max-w-2xl">{t("subtitle")}</p>
        <p className="text-brandy/65 text-base max-w-3xl mt-4 leading-relaxed">
          {t("intro", { cities: cityCount, countries: countryCount })}
        </p>

        <ToolsCrossNote current="search" />
      </section>

      <SearchClient cities={cities} />

      <div className="pt-12 md:pt-24">
        <Footer />
      </div>
    </main>
  );
}
