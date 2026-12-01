import { getTranslations, setRequestLocale } from "next-intl/server";
import { getCitiesWithBudget } from "@/lib/city-budget";
import { getSiteStats } from "@/lib/site-stats";
import { CITY_CONTENT } from "@/lib/cities-content";
import { QuizClient } from "@/components/quiz/QuizClient";
import { ToolsCrossNote } from "@/components/ToolsCrossNote";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { Footer } from "@/components/Footer";
import { type Locale } from "@/i18n/routing";
import { buildAlternates, buildOpenGraphDefaults, buildOgImage } from "@/lib/i18n-seo";
import { localizedPageMeta } from "@/lib/page-meta";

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
  const lm = localizedPageMeta("quiz", params.locale);
  return {
    title: lm?.title ?? "Куда переехать — пройдите тест за минуту | Relocost",
    description:
      lm?.description ?? "Не знаете, куда переехать? Ответьте на 6 вопросов о бюджете, климате и приоритетах — и получите персональную подборку городов для жизни за границей или в России.",
    alternates: buildAlternates("/quiz", params.locale),
    openGraph: {
      ...buildOpenGraphDefaults("/quiz", params.locale),
      title: lm?.ogTitle ?? "Тест: куда Вам переехать?",
      description:
        lm?.ogDescription ?? "6 вопросов о бюджете, климате и приоритетах — и персональная подборка городов.",
      type: "website",
      images: [buildOgImage("/quiz", params.locale, "Relocost — тест: куда переехать")],
    },
    twitter: {
      card: "summary_large_image",
      title: lm?.ogTitle ?? "Тест: куда Вам переехать?",
      description:
        lm?.ogDescription ?? "6 вопросов о бюджете, климате и приоритетах — и персональная подборка городов.",
      images: [buildOgImage("/quiz", params.locale, "Relocost — тест: куда переехать")],
    },
  };
}

export default async function QuizPage(
  props: {
    params: Promise<{ locale: Locale }>;
  }
) {
  const params = await props.params;
  setRequestLocale(params.locale);
  const tc = await getTranslations("common");
  const cities = await getCitiesWithBudget();
  // Было захардкожено "99+" — число городов растёт (см. lib/site-stats.ts про
  // тот же анти-паттерн), берём живьём из getSiteStats(), как остальной сайт.
  const { cityCount } = await getSiteStats();

  // Карта «русскоязычное сообщество» (difficulty_breakdown.community, 1–5) для
  // бонуса за русскоязычную среду в скоринге. Record (не Map) — сериализуемо в client.
  const community: Record<string, number> = {};
  for (const [slug, c] of Object.entries(CITY_CONTENT)) {
    const v = c.difficulty_breakdown?.community;
    if (typeof v === "number") community[slug] = v;
  }

  const ld = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "Тест: куда переехать",
    applicationCategory: "LifestyleApplication",
    operatingSystem: "Web",
    offers: { "@type": "Offer", price: "0", priceCurrency: "RUB" },
    description:
      "Интерактивный подбор города для переезда по бюджету, климату и приоритетам.",
  };

  return (
    <main id="main-content" tabIndex={-1} className="pb-12 md:pb-24">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }}
      />
      <Breadcrumbs
        items={[{ name: tc("home"), href: "/" }, { name: "Куда переехать — тест" }]}
      />

      <section className="max-w-2xl mx-auto px-6 pt-6 pb-2 text-center">
        <span className="eyebrow justify-center">Бесплатный подбор</span>
        <h1 className="font-serif text-4xl md:text-6xl text-cream leading-[1.05] mt-3 mb-3">
          Куда Вам переехать?
        </h1>
        <p className="text-brandy/80 text-lg max-w-xl mx-auto text-pretty">
          Ответьте на 6 коротких вопросов о бюджете, климате и приоритетах — и получите персональную подборку городов с ценами, деталями переезда и сравнением.
        </p>

        {/* Benefit pills */}
        <div className="flex flex-wrap justify-center gap-3 mt-3">
          {[
            `${cityCount}+ городов в базе`,
            "Бесплатно",
            "Результат за 1 минуту",
          ].map((text) => (
            <span
              key={text}
              className="inline-flex items-center gap-2 rounded-pill bg-surface border hairline px-4 py-2 text-sm text-brandy/75"
            >
              <svg
                width="13"
                height="13"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="text-copper shrink-0"
                aria-hidden
              >
                <polyline points="20 6 9 17 4 12" />
              </svg>
              {text}
            </span>
          ))}
        </div>

        <ToolsCrossNote current="quiz" />
      </section>

      <QuizClient cities={cities} community={community} />

      <div className="pt-8">
        <Footer />
      </div>
    </main>
  );
}
