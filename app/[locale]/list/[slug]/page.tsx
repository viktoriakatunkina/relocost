import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { getListData, getListDef, getAllListSlugs, type Tip } from "@/lib/lists";
import { ListCitiesGrid } from "@/components/lists/ListCitiesGrid";
import { ListPackageCTA } from "@/components/lists/ListPackageCTA";
import { CityDeepLinks } from "@/components/CityDeepLinks";
import { OtherLists } from "@/components/lists/OtherLists";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { Footer } from "@/components/Footer";
import { type Locale } from "@/i18n/routing";
import {
  buildAlternates,
  localizedUrl,
  buildOpenGraphDefaults,
  buildOgImage,
} from "@/lib/i18n-seo";

export const revalidate = 86400;

export function generateStaticParams() {
  const slugs = getAllListSlugs();
  return slugs.map((slug) => ({ locale: "ru", slug }));
}

export async function generateMetadata(
  props: {
    params: Promise<{ locale: Locale; slug: string }>;
  }
) {
  const params = await props.params;
  const def = getListDef(params.slug);
  if (!def) return {};
  return {
    title: def.seoTitle,
    description: def.seoDescription,
    alternates: buildAlternates(`/list/${params.slug}`, params.locale),
    openGraph: {
      ...buildOpenGraphDefaults(`/list/${params.slug}`, params.locale),
      title: def.title,
      description: def.seoDescription,
      type: "website",
      images: [buildOgImage("/", params.locale, `Relocost — ${def.title}`)],
    },
    twitter: {
      card: "summary_large_image",
      title: def.title,
      description: def.seoDescription,
      images: [buildOgImage("/", params.locale, `Relocost — ${def.title}`)],
    },
  };
}

export default async function ListPage(
  props: {
    params: Promise<{ locale: Locale; slug: string }>;
  }
) {
  const params = await props.params;
  setRequestLocale(params.locale);
  const tc = await getTranslations("common");
  const data = await getListData(params.slug);
  if (!data) notFound();
  const { def, cities } = data;

  const itemListLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: def.title,
    numberOfItems: cities.length,
    itemListElement: cities.map((c, i) => ({
      "@type": "ListItem",
      position: i + 1,
      url: localizedUrl(`/city/${c.slug}`, params.locale),
      name: c.name_ru,
    })),
  };

  return (
    <main id="main-content" tabIndex={-1} className="pb-12 md:pb-24">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListLd) }}
      />
      <Breadcrumbs
        items={[{ name: tc("home"), href: "/" }, { name: def.title }]}
      />

      <section className="max-w-6xl mx-auto px-6 pt-12 pb-4">
        <span className="eyebrow">{def.eyebrow}</span>
        <h1 className="font-serif text-4xl md:text-6xl text-cream leading-[1.05] mt-6 mb-6 max-w-3xl">
          {def.title}
        </h1>
        <p className="text-brandy/85 text-lg max-w-3xl leading-relaxed text-pretty">
          {def.intro}
        </p>
      </section>

      {def.tips.length > 0 && (
        <section className="max-w-6xl mx-auto px-6 pt-6 pb-2">
          {/* 2026-09-29: были голыми рамками без акцента (плоская bg-kombu-green,
              эмодзи как обычный текст) — теперь иконка в тёплой медной плашке
              и hover-лифт, тот же язык, что у CityCard/CountryCard/HeroStat. */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {def.tips.map((tip: Tip) => (
              <div
                key={tip.title}
                className="group rounded-2xl border hairline bg-surface p-5 transition hover:-translate-y-1 hover:border-copper/40 hover:shadow-card"
              >
                <span
                  className="inline-flex items-center justify-center w-11 h-11 rounded-xl bg-copper/15 text-xl leading-none mb-3 transition group-hover:bg-copper/25"
                  aria-hidden="true"
                >
                  {tip.icon}
                </span>
                <p className="font-serif text-cream text-base mb-1.5">{tip.title}</p>
                <p className="text-brandy/75 text-sm leading-relaxed text-pretty">{tip.text}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {cities.length > 0 && (
        <ListPackageCTA
          firstCitySlug={cities[0].slug}
          firstCityName={cities[0].name_ru}
        />
      )}

      <section className="max-w-6xl mx-auto px-6 pt-8">
        {cities.length === 0 ? (
          <p className="text-brandy/70">Пока нет подходящих городов.</p>
        ) : (
          <ListCitiesGrid cities={cities} />
        )}
      </section>

      <CityDeepLinks
        cities={cities.map((c) => ({ slug: c.slug, name: c.name_ru }))}
        title="Бюджет и цены по городам подборки"
        note="Развернутый расчет на месяц и полная таблица цен по каждому городу из списка."
      />

      <OtherLists currentSlug={def.slug} />

      <div className="pt-12 md:pt-24">
        <Footer />
      </div>
    </main>
  );
}
