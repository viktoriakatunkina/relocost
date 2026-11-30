import { notFound } from "next/navigation";
import { Prata, Golos_Text } from "next/font/google";
import { getTranslations } from "next-intl/server";
import { supabase, unwrapOrThrow } from "@/lib/supabase";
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
import { getVisa } from "@/lib/visa";
import { getDifficulty } from "@/lib/difficulty";
import { cityVerdict } from "@/lib/city-verdict";
import { getCityQuality } from "@/lib/city-quality";
import { buildCityVerdictBlock } from "@/lib/city-verdict-block";
import { computeLifeScore } from "@/lib/livingScore";
import { monthlyBudgetFrom } from "@/lib/city-budget";
import { buildCityFaqItems } from "@/components/city/CityDynamicFAQ";
import { buildCityFaqExtra } from "@/lib/city-faq-extra";
import { CITY_ROUTES } from "@/lib/city-routes";
import { cityPhotoSrc } from "@/lib/photo";
import { CitySchema } from "@/components/city/CitySchema";
import { ProductSchema } from "@/components/city/ProductSchema";
import { Footer } from "@/components/Footer";
import { EmailSignupInline } from "@/components/blog/EmailSignup";

import { Section } from "@/components/redesign/Section";
import { Eyebrow } from "@/components/redesign/Eyebrow";
import { Hero } from "@/components/redesign/Hero";
import { QuickFactsStrip } from "@/components/redesign/QuickFactsStrip";
import { TabsNav } from "@/components/redesign/TabsNav";
import { LivingScoreRing } from "@/components/redesign/LivingScoreRing";
import { VerdictBlock } from "@/components/redesign/VerdictBlock";
import { PullQuote } from "@/components/redesign/PullQuote";
import { WhyMoveTiles } from "@/components/redesign/WhyMoveTiles";
import { JournalSection } from "@/components/redesign/JournalSection";
import { Gallery } from "@/components/redesign/Gallery";
import { HouseholdBudget } from "@/components/redesign/HouseholdBudget";
import { PackagesSection } from "@/components/redesign/PackagesSection";
import { MoveCalculator } from "@/components/redesign/MoveCalculator";
import { CategoryPrices } from "@/components/redesign/CategoryPrices";
import { StartupCostsCard } from "@/components/redesign/StartupCostsCard";
import { TripBanner } from "@/components/redesign/TripBanner";
import { QualityScales } from "@/components/redesign/QualityScales";
import { CostVsMoscowBlock } from "@/components/redesign/CostVsMoscowBlock";
import { MoneySlider } from "@/components/redesign/MoneySlider";
import { NumbeoDiffCards } from "@/components/redesign/NumbeoDiffCards";
import { DifficultyScales } from "@/components/redesign/DifficultyScales";
import { WorkSection } from "@/components/redesign/WorkSection";
import { BestPlacesSection } from "@/components/redesign/BestPlacesSection";
import { VisaStepper } from "@/components/redesign/VisaStepper";
import { PartnerCards } from "@/components/redesign/PartnerCards";
import { ProsConsRaw } from "@/components/redesign/ProsConsRaw";
import { ReviewCards } from "@/components/redesign/ReviewCards";
import { FaqAccordion } from "@/components/redesign/FaqAccordion";
import { ReadMoreSection } from "@/components/redesign/ReadMoreSection";
import { StickyBuyBar } from "@/components/redesign/StickyBuyBar";

// ---------------------------------------------------------------------------
// ДЕМО-страница редизайна. Маршрут /redesign/city/[slug], noindex (см.
// generateMetadata). Боевая /city/[slug] и components/city/* не изменены —
// эта страница только читает те же данные (Supabase + lib/*) и строит
// отдельную вёрстку в components/redesign/.
//
// Сейчас полноценные данные (CITY_CONTENT/CITY_EXTRA) есть только для
// нескольких городов-флагманов — демо сделано на Тбилиси, как и просили в
// ТЗ. generateStaticParams предсобирает только его; другие slug технически
// отрендерятся (dynamicParams=true), но часть разделов может не показаться
// без контента — это ожидаемо для демо, не баг.
// ---------------------------------------------------------------------------

// Шрифты — Prata (заголовки/крупные цифры) и Golos Text (текст/интерфейс) —
// подключены ТОЛЬКО на этой демо-странице через next/font/google. Отдельного
// layout.tsx для этого маршрута нет: next/font прекрасно работает и в
// page.tsx, а добавление вложенного layout.tsx под [locale]/redesign/city/
// [slug] ломало автогенерацию typedRoutes Next 16 (.next/dev/types/
// validator.ts падал с ошибкой типов на LayoutConfig — это единственный
// маршрут в проекте со своим неглавным layout.tsx, похоже на краевой
// случай самого Next 16 + next-intl, не ошибка в коде этой страницы).
const prata = Prata({
  subsets: ["cyrillic", "latin"],
  weight: ["400"],
  variable: "--font-prata",
  display: "swap",
});

const golos = Golos_Text({
  subsets: ["cyrillic", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-golos",
  display: "swap",
});

export const revalidate = 3600;
export const dynamicParams = true;

export function generateStaticParams() {
  return [{ slug: "tbilisi" }];
}

export async function generateMetadata() {
  return {
    title: "Редизайн страницы города — демо (не публикуется)",
    robots: { index: false, follow: false },
  };
}

export default async function RedesignCityPage(props: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const params = await props.params;
  const tCity = await getTranslations("city");
  const tScore = await getTranslations("livingScore");
  const tVerdict = await getTranslations("cityVerdict");

  const city = await unwrapOrThrow(
    supabase.from("cities").select("*").eq("slug", params.slug).maybeSingle(),
    `redesign/city/[slug] getCity(${params.slug})`,
  );
  if (!city) notFound();
  const c = city as City;
  const name = c.name_ru;

  const content = CITY_CONTENT[c.slug]
    ? { ...CITY_CONTENT[c.slug], ...CITY_EXTRA[c.slug] }
    : undefined;

  const [prices, similar, articles, moscowBaseline] = await Promise.all([
    getPricesByCity(c.id),
    getSimilarCities(c, 4),
    getPostsForCity(c.id, c.country_slug, 3),
    getMoscowBaseline(),
  ]);

  const moscowComparison = c.slug === "moscow" ? null : cityVsMoscow(prices, moscowBaseline);
  const cityCostIndex =
    c.slug === "moscow" ? 100 : moscowComparison ? moscowCostIndex(moscowComparison.avgDiff) : null;
  const moscowSecondPersonText = moscowSecondPerson(moscowComparison, cityIn(c.slug, c.name_ru));

  const faqCases = { cityIn: cityIn(c.slug, c.name_ru), cityTo: cityTo(c.slug, c.name_ru) };
  const { min_rent, monthly_from } = monthlyBudgetFrom(Object.values(prices).flat());
  const cityForScore = { ...c, min_rent, monthly_from };
  const cityQuality = getCityQuality(c.slug);
  const allPricesList = Object.values(prices).flat();
  const hasTrip = !!CITY_ROUTES[c.slug];
  const lifeScoreResult = computeLifeScore(cityForScore, cityQuality, allPricesList);

  const verdictBlock = buildCityVerdictBlock(c, {
    eyebrow: tVerdict("eyebrow"),
    title: tVerdict("title"),
    prosCheapHousing: tVerdict("prosCheapHousing"),
    prosCheapLife: tVerdict("prosCheapLife"),
    prosVisuFree: tVerdict("prosVisuFree"),
    prosMildClimate: tVerdict("prosMildClimate"),
    prosHighSafety: tVerdict("prosHighSafety"),
    prosGoodMedicine: tVerdict("prosGoodMedicine"),
    prosHighQualityLife: tVerdict("prosHighQualityLife"),
    prosGoodTransport: tVerdict("prosGoodTransport"),
    prosCleanEcology: tVerdict("prosCleanEcology"),
    consExpensiveHousing: tVerdict("consExpensiveHousing"),
    consExpensiveLife: tVerdict("consExpensiveLife"),
    consVisaNeeded: tVerdict("consVisaNeeded"),
    consLanguageBarrier: tVerdict("consLanguageBarrier"),
    consHarshClimate: tVerdict("consHarshClimate"),
    consLowSafety: tVerdict("consLowSafety"),
    consPoorEcology: tVerdict("consPoorEcology"),
    consPoorMedicine: tVerdict("consPoorMedicine"),
    consLittleData: tVerdict("consLittleData"),
    audienceFreelancers: tVerdict("audienceFreelancers"),
    audienceFamilies: tVerdict("audienceFamilies"),
    audiencePensioners: tVerdict("audiencePensioners"),
    audienceStudents: tVerdict("audienceStudents"),
    audienceBudget: tVerdict("audienceBudget"),
    audienceNomads: tVerdict("audienceNomads"),
    audienceSafety: tVerdict("audienceSafety"),
    phraseTemplate: tVerdict("phraseTemplate"),
    advantageCheap: tVerdict("advantageCheap"),
    advantageSafe: tVerdict("advantageSafe"),
    advantageClimate: tVerdict("advantageClimate"),
    advantageQuality: tVerdict("advantageQuality"),
    advantageEasy: tVerdict("advantageEasy"),
  }, name, { min_rent, monthly_from, quality: cityQuality });

  const livingScoreT = {
    eyebrow: tScore("eyebrow"),
    title: tScore("title"),
    subtitle: tScore("subtitle"),
    totalLabel: tScore("totalLabel"),
    availableCategories: tScore("availableCategories"),
    noData: tScore("noData"),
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

  // Секция 04 «Стоит ли переезжать» — те же данные, что у боевого CitySummary.tsx.
  const verdictPhrase = cityIn(c.slug, c.name_ru);
  const verdictText = cityVerdict(c, verdictPhrase, content);
  const visaValue = c.is_foreign
    ? content?.visa_steps?.[0]?.title ?? "Зависит от страны — см. раздел «Виза»"
    : "Не нужна — переезд внутри России";
  const difficultyValue = getDifficulty(c)?.label ?? "—";
  const whyMoveTiles = [
    { label: "Стоимость жизни", value: "Реальный месячный бюджет — в калькуляторе ниже" },
    { label: c.is_foreign ? "Виза для россиян" : "Документы", value: visaValue },
    { label: "Язык", value: c.language ?? "—" },
    { label: "Сложность переезда", value: difficultyValue },
  ];
  const prosLine = content?.pros?.length
    ? [content.pros[0], content.pros[1]].filter(Boolean).join("; ") + "."
    : null;
  const consLine = content?.cons?.length
    ? [content.cons[0], content.cons[1]].filter(Boolean).join("; ") + "."
    : null;

  // FAQ — тот же пайплайн сборки/дедупа, что на боевой странице.
  const cityFaqItemsRaw = [
    ...(content?.faq ?? []).map((f) => ({ q: f.question, a: f.answer })),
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
    ),
    ...(content ? buildCityFaqExtra(c, content, faqCases) : []),
  ];
  const seenFaqQuestions = new Set<string>();
  const cityFaqItems = cityFaqItemsRaw.filter((it) => {
    const q = it.q.trim();
    const a = it.a.trim();
    if (!q || !a || seenFaqQuestions.has(q)) return false;
    seenFaqQuestions.add(q);
    return true;
  });
  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: cityFaqItems.map((it) => ({
      "@type": "Question",
      name: it.q,
      acceptedAnswer: { "@type": "Answer", text: it.a },
    })),
  };

  const tabs = [
    { id: "calculator", label: "Калькулятор" },
    { id: "prices", label: "Цены" },
    ...(c.is_foreign ? [{ id: "visa", label: "Виза" }] : []),
    { id: "places", label: "Места" },
    { id: "reviews", label: "Опыт переехавших" },
    { id: "faq", label: "FAQ" },
  ];

  const introParas = (content?.intro_long ?? "").split("\n\n");

  return (
    <main
      className={`${prata.variable} ${golos.variable} font-golos bg-rd-sand text-rd-ink pb-24 md:pb-0`}
      style={{ colorScheme: "light" }}
    >
      <CitySchema city={c} />
      <ProductSchema city={c} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />

      <Hero city={c} name={name} intro={c.intro_text} costIndex={cityCostIndex} />

      <div className="bg-rd-paper py-10 md:py-14">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
          <QuickFactsStrip city={c} costIndex={cityCostIndex} />
        </div>
      </div>

      <TabsNav items={tabs} />

      {lifeScoreResult.availableCount > 0 && (
        <Section id="living-score" bg="sand">
          <Eyebrow number="01">Индекс качества жизни</Eyebrow>
          <h2 className="font-prata text-[32px] md:text-[48px] leading-[1.12] text-rd-ink mb-8 [text-wrap:balance]">
            {tScore("title").replace("{city}", name)}
          </h2>
          <LivingScoreRing result={lifeScoreResult} t={livingScoreT} />
        </Section>
      )}

      {verdictBlock.hasEnoughData && (
        <Section id="about" bg="paper">
          <Eyebrow number="02">Коротко о городе</Eyebrow>
          <h2 className="font-prata text-[32px] md:text-[48px] leading-[1.12] text-rd-ink mb-8 [text-wrap:balance]">
            {tVerdict("title")}
          </h2>
          <VerdictBlock
            block={verdictBlock}
            prosTitle={tVerdict("prosTitle")}
            consTitle={tVerdict("consTitle")}
            audienceTitle={tVerdict("audienceTitle")}
          />
        </Section>
      )}

      {verdictBlock.hasEnoughData && verdictBlock.phrase && (
        <Section bg="pine" className="!py-10 md:!py-14">
          <PullQuote tone="dark">{verdictBlock.phrase}</PullQuote>
        </Section>
      )}

      <Section id="facts" bg="sand">
        <Eyebrow number="03">Цены на продукты и услуги</Eyebrow>
        <h2 className="font-prata text-[32px] md:text-[48px] leading-[1.12] text-rd-ink mb-8 [text-wrap:balance]">
          Сколько стоят привычные вещи
        </h2>
        <QuickFactsStrip city={c} costIndex={null} />
      </Section>

      <Section id="why-move" bg="paper">
        <Eyebrow number="04">Стоит ли переезжать</Eyebrow>
        <h2 className="font-prata text-[32px] md:text-[48px] leading-[1.12] text-rd-ink mb-5 [text-wrap:balance]">
          Стоит ли переезжать {verdictPhrase}?
        </h2>
        <p className="text-rd-ink-soft text-lg leading-relaxed max-w-[68ch] mb-8 [text-wrap:pretty]">
          {verdictText}
        </p>
        <WhyMoveTiles tiles={whyMoveTiles} prosLine={prosLine} consLine={consLine} />
      </Section>

      {content?.intro_long && introParas.length >= 3 && (
        <Section id="life" bg="sand">
          <Eyebrow number="05">О городе</Eyebrow>
          <h2 className="font-prata text-[32px] md:text-[48px] leading-[1.12] text-rd-ink mb-8 [text-wrap:balance]">
            Жизнь в {name}
          </h2>
          <JournalSection
            paragraphs={[
              { text: introParas[0], dropCap: true },
              { text: introParas[1].split(". ").slice(0, Math.ceil(introParas[1].split(". ").length / 2)).join(". ") + (introParas[1].includes(".") ? "." : "") },
              { text: introParas[1].split(". ").slice(Math.ceil(introParas[1].split(". ").length / 2)).join(". ") },
              { text: introParas[2] ?? "" },
            ]}
            quote={`«Мягкий» переезд без культурного шока`}
            photoSrc={cityPhotoSrc(c.slug, c.image_url, c.unsplash_url, { w: 900, q: 80 })}
            photoAlt={`Балконы Старого города, ${name}`}
          />
        </Section>
      )}

      <Section id="gallery" bg="paper">
        <Eyebrow number="06">Город в кадрах</Eyebrow>
        <h2 className="font-prata text-[32px] md:text-[48px] leading-[1.12] text-rd-ink mb-8 [text-wrap:balance]">
          {name} вблизи
        </h2>
        <Gallery
          cityName={name}
          gallery={c.gallery}
          unsplashUrl={c.image_url ?? c.unsplash_url}
          authorName={c.unsplash_author_name}
          authorUrl={c.unsplash_author_url}
        />
      </Section>

      <Section id="budget-from" bg="pine">
        <Eyebrow number="07" tone="dark">Бюджет от</Eyebrow>
        <h2 className="font-prata text-[32px] md:text-[48px] leading-[1.12] text-rd-dark-heading mb-8 [text-wrap:balance]">
          Сколько нужно на месяц
        </h2>
        <HouseholdBudget prices={prices} cityName={name} slug={c.slug} costIndex={c.slug === "moscow" ? null : cityCostIndex} />
      </Section>

      <Section id="packages" bg="clay">
        <Eyebrow number="08">Пакеты по {name}</Eyebrow>
        <h2 className="font-prata text-[32px] md:text-[48px] leading-[1.12] text-rd-ink mb-8 [text-wrap:balance]">
          Готовые отчёты для переезда
        </h2>
        <PackagesSection slug={c.slug} cityName={name} />
      </Section>

      <Section id="calculator" bg="sand">
        <Eyebrow number="09">Калькулятор переезда</Eyebrow>
        <h2 className="font-prata text-[32px] md:text-[48px] leading-[1.12] text-rd-ink mb-8 [text-wrap:balance]">
          Калькулятор переезда
        </h2>
        <MoveCalculator slug={c.slug} prices={prices} cityName={name} />
      </Section>

      <Section id="prices" bg="paper">
        <Eyebrow number="10">Цены по категориям</Eyebrow>
        <h2 className="font-prata text-[32px] md:text-[48px] leading-[1.12] text-rd-ink mb-8 [text-wrap:balance]">
          Цены по категориям
        </h2>
        <CategoryPrices prices={prices} slug={c.slug} />
      </Section>

      <Section id="startup" bg="sand">
        <Eyebrow number="11">Разово, на старте</Eyebrow>
        <h2 className="font-prata text-[32px] md:text-[48px] leading-[1.12] text-rd-ink mb-8 [text-wrap:balance]">
          Стартовые расходы на переезд
        </h2>
        <StartupCostsCard
          prices={prices}
          cityName={name}
          slug={c.slug}
          countrySlug={c.country_slug}
          visaFree={getVisa(c).status === "visa_free"}
        />
      </Section>

      {hasTrip && (
        <div className="bg-rd-paper py-10 md:py-14">
          <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
            <TripBanner slug={c.slug} cityName={name} />
          </div>
        </div>
      )}

      {cityQuality && (
        <Section id="quality" bg="sand">
          <Eyebrow number="12">Качество жизни</Eyebrow>
          <h2 className="font-prata text-[32px] md:text-[48px] leading-[1.12] text-rd-ink mb-8 [text-wrap:balance]">
            Безопасность и среда в {name}
          </h2>
          <QualityScales data={cityQuality} />
        </Section>
      )}

      {moscowComparison && (
        <Section id="vs-moscow" bg="pine">
          <Eyebrow number="13" tone="dark">Сравнение с Москвой</Eyebrow>
          <h2 className="font-prata text-[32px] md:text-[48px] leading-[1.12] text-rd-dark-heading mb-5 [text-wrap:balance]">
            {name} против Москвы
          </h2>
          {moscowSecondPersonText && (
            <p className="text-rd-dark-text text-lg mb-8 max-w-2xl [text-wrap:pretty]">{moscowSecondPersonText}</p>
          )}
          <CostVsMoscowBlock comparison={moscowComparison} />
        </Section>
      )}

      {moscowComparison && (
        <Section id="earn-equivalent" bg="sand">
          <Eyebrow number="14">Сколько нужно на жизнь</Eyebrow>
          <h2 className="font-prata text-[32px] md:text-[48px] leading-[1.12] text-rd-ink mb-8 [text-wrap:balance]">
            Сколько денег нужно в {name}
          </h2>
          <MoneySlider slug={c.slug} cityName={name} avgDiff={moscowComparison.avgDiff} />
        </Section>
      )}

      <Section id="vs-numbeo" bg="paper" narrow>
        <Eyebrow number="15">Чем мы отличаемся</Eyebrow>
        <h2 className="font-prata text-[32px] md:text-[48px] leading-[1.12] text-rd-ink mb-8 [text-wrap:balance]">
          Relocost vs Numbeo
        </h2>
        <NumbeoDiffCards
          items={[
            {
              title: "Рубли по курсу ЦБ",
              text: `Все цены ${faqCases.cityIn} на этой странице уже пересчитаны в рубли по официальному курсу ЦБ РФ — не нужно переводить валюту самостоятельно, как на Numbeo.`,
            },
            ...(c.is_foreign
              ? [
                  {
                    title: "Визовые условия для россиян",
                    text:
                      getVisa(c).status === "visa_free"
                        ? `${faqCases.cityIn[0].toUpperCase()}${faqCases.cityIn.slice(1)} виза заранее не нужна — у Numbeo таких деталей нет вовсе.`
                        : `Для переезда ${faqCases.cityTo} россиянам нужна виза заранее — мы прямо пишем об этом в разделе «Виза».`,
                  },
                ]
              : []),
            {
              title: "Индекс от Москвы, не Нью-Йорка",
              text: "Сравниваем стоимость жизни с Москвой (100) — не с Нью-Йорком, как Numbeo.",
            },
          ]}
        />
      </Section>

      {content && (
        <Section id="difficulty" bg="sand">
          <Eyebrow number="16">Оценка</Eyebrow>
          <h2 className="font-prata text-[32px] md:text-[48px] leading-[1.12] text-rd-ink mb-8 [text-wrap:balance]">
            Сложность переезда
          </h2>
          <DifficultyScales breakdown={content.difficulty_breakdown} />
        </Section>
      )}

      {content?.work && (
        <Section id="work" bg="paper">
          <Eyebrow number="17">Работа и удалёнка</Eyebrow>
          <h2 className="font-prata text-[32px] md:text-[48px] leading-[1.12] text-rd-ink mb-8 [text-wrap:balance]">
            Работа в {name}
          </h2>
          <WorkSection work={content.work} />
        </Section>
      )}

      {content && (
        <Section id="places" bg="sand">
          <Eyebrow number="18">Локации</Eyebrow>
          <h2 className="font-prata text-[32px] md:text-[48px] leading-[1.12] text-rd-ink mb-3 [text-wrap:balance]">
            Лучшие места
          </h2>
          <p className="text-rd-ink-soft text-lg mb-8 max-w-xl [text-wrap:pretty]">
            Кафе, рестораны, районы и коворкинги, которые рекомендуют переехавшие.
          </p>
          <BestPlacesSection slug={c.slug} cityName={name} places={content.best_places} />
        </Section>
      )}

      {content?.districts && (
        <Section id="districts" bg="paper">
          <Eyebrow number="19">Районы</Eyebrow>
          <h2 className="font-prata text-[32px] md:text-[48px] leading-[1.12] text-rd-ink mb-8 [text-wrap:balance]">
            Районы для жизни
          </h2>
          <div className="grid sm:grid-cols-2 gap-4">
            {content.districts.map((d) => (
              <div key={d.name} className="rounded-2xl border border-rd-line bg-rd-card p-5">
                <h3 className="font-prata text-xl text-rd-ink mb-2">{d.name}</h3>
                <p className="text-rd-ink-soft text-sm leading-relaxed mb-3 [text-wrap:pretty]">{d.vibe}</p>
                <div className="flex items-center justify-between text-sm pt-3 border-t border-rd-line">
                  <span className="text-rd-copper-dark font-medium">от {d.rent}</span>
                  <span className="text-rd-muted text-right">{d.for_whom}</span>
                </div>
              </div>
            ))}
          </div>
        </Section>
      )}

      {content && (
        <Section id="visa" bg="sand">
          <Eyebrow number="20">Документы</Eyebrow>
          <h2 className="font-prata text-[32px] md:text-[48px] leading-[1.12] text-rd-ink mb-8 [text-wrap:balance]">
            {c.is_foreign ? "Виза и легализация" : "Регистрация и быт"}
          </h2>
          <VisaStepper steps={content.visa_steps} />
        </Section>
      )}

      {c.is_foreign && (
        <Section id="partners" bg="paper">
          <Eyebrow number="21">Партнёры</Eyebrow>
          <h2 className="font-prata text-[32px] md:text-[48px] leading-[1.12] text-rd-ink mb-8 [text-wrap:balance]">
            Подготовьтесь к переезду
          </h2>
          <PartnerCards />
        </Section>
      )}

      {content && content.pros.length > 0 && content.cons.length > 0 && (
        <Section id="pros-cons" bg="sand">
          <Eyebrow number="22">За и против</Eyebrow>
          <h2 className="font-prata text-[32px] md:text-[48px] leading-[1.12] text-rd-ink mb-8 [text-wrap:balance]">
            Плюсы и минусы
          </h2>
          <ProsConsRaw pros={content.pros} cons={content.cons} />
        </Section>
      )}

      {content?.reviews && content.reviews.length > 0 && (
        <Section id="reviews" bg="paper">
          <Eyebrow number="23">Опыт</Eyebrow>
          <h2 className="font-prata text-[32px] md:text-[48px] leading-[1.12] text-rd-ink mb-3 [text-wrap:balance]">
            Типичный опыт переехавших
          </h2>
          <ReviewCards reviews={content.reviews} cityName={name} />
        </Section>
      )}

      {cityFaqItems.length > 0 && (
        <Section id="faq" bg="sand">
          <Eyebrow number="24">{tCity("faqEyebrow")}</Eyebrow>
          <h2 className="font-prata text-[32px] md:text-[48px] leading-[1.12] text-rd-ink mb-8 [text-wrap:balance]">
            {tCity("faqTitle").replace("{cityIn}", faqCases.cityIn).replace("{city}", name)}
          </h2>
          <FaqAccordion items={cityFaqItems} />
        </Section>
      )}

      <Section id="read-more" bg="paper">
        <Eyebrow number="25">Читайте также</Eyebrow>
        <h2 className="font-prata text-[32px] md:text-[48px] leading-[1.12] text-rd-ink mb-8 [text-wrap:balance]">
          Похожие материалы и сравнения
        </h2>
        <ReadMoreSection current={c} posts={articles} similar={similar} isForeign={c.is_foreign} />
      </Section>

      <Section bg="paper" className="!pt-0">
        <EmailSignupInline
          source={`redesign-city-${c.slug}`}
          variant={c.country_slug === "russia" ? "russia" : "foreign"}
          title={`Чек-лист переезда ${cityTo(c.slug, c.name_ru)}`}
          description={`Документы, жильё, деньги и первые недели ${cityIn(c.slug, c.name_ru)} — всё по шагам, бесплатно.`}
        />
      </Section>

      <div className="bg-rd-pine">
        <Footer />
      </div>

      <StickyBuyBar slug={c.slug} isForeign={c.is_foreign} cityName={name} />
    </main>
  );
}
