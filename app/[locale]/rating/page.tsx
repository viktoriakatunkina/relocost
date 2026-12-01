import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getCitiesWithBudget } from "@/lib/city-budget";
import { CITY_CONTENT } from "@/lib/cities-content";
import { computeLivingScore } from "@/lib/rating";
import { CITY_PACKAGES } from "@/lib/packages";
import { RatingClient, type RatedCity } from "@/components/rating/RatingClient";
import { ToolsCrossNote } from "@/components/ToolsCrossNote";
import { CityDeepLinks } from "@/components/CityDeepLinks";
import { CrossLinks } from "@/components/CrossLinks";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { Footer } from "@/components/Footer";
import { type Locale } from "@/i18n/routing";
import {
  buildAlternates,
  localizedUrl,
  buildOpenGraphDefaults,
  buildOgImage,
} from "@/lib/i18n-seo";
import { localizedPageMeta } from "@/lib/page-meta";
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
  // 2026-11-18 (аудит вёрстки, п.24): было захардкожено "240+" — H1 на
  // странице (ниже, rated.length) уже считает живьём и показывал "264+",
  // несостыковка title/H1 прямо в выдаче и на странице. getSiteStats() —
  // тот же живой источник счётчика городов, что уже использует /match.
  const { cityCount } = await getSiteStats();
  const lm = localizedPageMeta("rating", params.locale, { cityCount });
  const ogTitle = lm?.ogTitle ?? `Куда лучше переехать: рейтинг ${cityCount}+ городов`;
  const ogDescription = lm?.ogDescription ?? "Честный рейтинг без выдуманных баллов — только доступность, климат, виза и инфраструктура.";
  // "рейтинг для переезда" — абстрактная фраза, мало похожая на реальный
  // запрос. "Куда лучше переехать" ближе к тому, как формулируют вопрос
  // (см. успешный паттерн топ-статей блога вида "куда переехать..."), плюс
  // конкретная цифра и честная методология как УТП против Numbeo (которую
  // реально гуглят по бренду).
  return {
    title: lm?.title ?? `Куда лучше переехать: рейтинг ${cityCount}+ городов по цене и климату 2026 | Relocost`,
    description:
      lm?.description ?? `Честный рейтинг городов для переезда без выдуманных баллов безопасности и медицины — только то, что реально измерено: цена, климат, виза, инфраструктура. Сортируйте и сравнивайте ${cityCount}+ направлений.`,
    alternates: buildAlternates("/rating", params.locale),
    openGraph: {
      ...buildOpenGraphDefaults("/rating", params.locale),
      title: ogTitle,
      description: ogDescription,
      type: "website",
      images: [
        buildOgImage("/rating", params.locale, "Relocost — рейтинг городов для переезда"),
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: ogTitle,
      description: ogDescription,
      images: [
        buildOgImage("/rating", params.locale, "Relocost — рейтинг городов для переезда"),
      ],
    },
  };
}

export default async function RatingPage(
  props: {
    params: Promise<{ locale: Locale }>;
  }
) {
  const params = await props.params;
  setRequestLocale(params.locale);
  const tc = await getTranslations("common");
  const cities = await getCitiesWithBudget();

  const rated: RatedCity[] = cities
    .map((c) => {
      const breakdown = CITY_CONTENT[c.slug]?.difficulty_breakdown;
      const score = computeLivingScore(c, breakdown);
      const axes = Object.fromEntries(
        score.axes.map((a) => [a.key, { value: a.value, available: a.available }]),
      ) as RatedCity["axes"];
      return {
        slug: c.slug,
        name: c.name_ru,
        country: c.country_ru,
        flag: c.flag_emoji ?? "",
        total: score.total,
        coverage: score.coverage,
        axes,
      };
    })
    .sort((a, b) => b.total - a.total);

  const itemListLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Рейтинг городов для переезда",
    numberOfItems: rated.length,
    itemListElement: rated.slice(0, 50).map((c, i) => ({
      "@type": "ListItem",
      position: i + 1,
      url: localizedUrl(`/city/${c.slug}`, params.locale),
      name: c.name,
    })),
  };

  return (
    <main id="main-content" tabIndex={-1} className="pb-12 md:pb-24">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListLd) }}
      />
      <Breadcrumbs
        items={[{ name: tc("home"), href: "/" }, { name: "Рейтинг городов" }]}
      />

      <section className="max-w-4xl mx-auto px-6 pt-12 pb-8">
        <span className="eyebrow">Рейтинг</span>
        {/* 2026-11-16 (аудит /rating): "рейтинг для переезда" — абстрактная
            фраза. "Куда лучше переехать" ближе к тому, как реально задают
            вопрос (см. успешный паттерн топ-статей блога). */}
        <h1 className="font-serif text-4xl md:text-6xl text-cream leading-[1.05] mt-6 mb-5 max-w-3xl">
          Куда лучше переехать: рейтинг {rated.length}+ городов
        </h1>
        <p className="text-brandy/80 text-lg max-w-2xl text-pretty">
          Честный рейтинг без выдуманных баллов безопасности и медицины — только то, что реально измерено: доступность, климат, простота переезда и инфраструктура. Сортируйте по любому параметру и переходите на страницу города.
        </p>

        {/* Axis pills */}
        <div className="flex flex-wrap gap-2 mt-6">
          {[
            { label: "Доступность", desc: "цены и бюджет" },
            { label: "Климат", desc: "температура и сезоны" },
            { label: "Переезд", desc: "виза и сложность" },
            { label: "Инфраструктура", desc: "где есть данные" },
          ].map((ax) => (
            <span
              key={ax.label}
              className="inline-flex items-center gap-1.5 rounded-pill bg-surface border hairline px-3 py-1.5 text-xs text-brandy/70"
            >
              <span className="text-cream font-medium">{ax.label}</span>
              {/* 2026-11-18 (аудит вёрстки, п.24): был только gap-1.5 между
                  названием и подсказкой — визуально сливались в одну фразу
                  («Доступность  цены и бюджет»). Добавлен приглушённый
                  разделитель «·». */}
              <span aria-hidden className="text-brandy/30">·</span>
              <span className="text-brandy/45">{ax.desc}</span>
            </span>
          ))}
        </div>

        <p className="mt-5 text-xs text-brandy/45 max-w-xl">
          Оценка для переезда, а не «уровень жизни вообще». Безопасность и медицину числом не оцениваем — только то, что реально измерили. Города с неполными данными помечены.
        </p>

        <ToolsCrossNote current="rating" />
      </section>

      <RatingClient cities={rated} />

      {/* CTA (аудит /rating, 2026-11-16): рейтинг показывает, где лучше в
          среднем — но не учитывает состав семьи, стиль жизни и доход
          конкретного человека. Переход к топ-3 города рейтинга + к
          калькулятору, а не только пассивный просмотр таблицы. */}
      <section className="max-w-6xl mx-auto px-6 pt-10">
        <div
          className="rounded-2xl border border-copper/60 px-5 py-5 flex flex-col sm:flex-row sm:items-center gap-4"
          style={{
            background:
              "linear-gradient(135deg, rgba(232,155,110,0.18) 0%, rgba(232,155,110,0.06) 100%)",
          }}
        >
          <div className="flex-1">
            <p className="font-serif text-lg md:text-xl text-cream leading-tight mb-1.5">
              Рейтинг показывает, где лучше в среднем
            </p>
            <p className="text-brandy/80 text-sm">
              Точную цифру под ваш бюджет, состав семьи и стиль жизни посчитает калькулятор — а детальный отчет по городу (аренда, еда, транспорт) открывается от {Math.min(CITY_PACKAGES.places.price, CITY_PACKAGES.budget.price, CITY_PACKAGES.bundle.price)} ₽.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            {rated.slice(0, 3).map((c) => (
              <Link
                key={c.slug}
                href={`/city/${c.slug}#prices`}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-pill border border-copper/50 text-copper text-sm font-semibold hover:bg-copper/10 transition whitespace-nowrap"
              >
                {c.name}
                <span aria-hidden>→</span>
              </Link>
            ))}
            <Link
              href="/"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-pill bg-copper text-pine-tree font-bold text-sm hover:bg-pale-copper hover:shadow-glow transition whitespace-nowrap"
            >
              Посчитать свой бюджет
              <span aria-hidden>→</span>
            </Link>
          </div>
        </div>
      </section>

      <CityDeepLinks
        cities={rated.slice(0, 60).map((c) => ({ slug: c.slug, name: c.name }))}
        title="Бюджет и цены по городам рейтинга"
        note="Топ-60 направлений рейтинга: детальный расчет бюджета на месяц и полная таблица цен по каждому городу."
      />

      <CrossLinks
        links={[
          { href: "/countries", label: "Все страны" },
          { href: "/search", label: "Подобрать город" },
          { href: "/compare/tbilisi-vs-yerevan", label: "Тбилиси или Ереван" },
          { href: "/compare/almaty-vs-tbilisi", label: "Алматы или Тбилиси" },
        ]}
      />

      <div className="pt-16">
        <Footer />
      </div>
    </main>
  );
}
