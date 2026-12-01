// Автогенерируемый FAQ для страниц стран (из реальных данных о городах).
//
// JSON-LD здесь НЕ рендерится: на странице страны есть вторая FAQ-секция
// (CountryFAQ), а Google учитывает только один блок FAQPage на страницу.
// Разметку собирает страница один раз через <FaqSchema> из объединённого
// списка вопросов обеих секций.
//
// UI-аудит 2026-10-28: items[0..2] buildCountryDynamicFaqItems() (стоимость
// жизни / самый дешевый город / виза) пересекаются по смыслу с CountryFAQ
// выше на странице. Страница (app/[locale]/country/[slug]/page.tsx) передает
// сюда в items УЖЕ отфильтрованную версию без видимых дублей, а в FaqSchema —
// полный список (schema.org трогать не нужно). Если меняешь порядок/состав
// вопросов в buildCountryDynamicFaqItems, синхронизируй индексы фильтра
// dynFaqHideCost/dynFaqHideVisa в page.tsx.

import type { CityWithMinRent } from "@/lib/types";
import type { FaqItem } from "@/components/FaqSchema";
import { typo } from "@/lib/typography";
import { countryIn, countryTo, countryOf } from "@/lib/country-prepositional";
import { pluralRu } from "@/lib/trip-format";

function fmt(n: number) {
  return n.toLocaleString("ru-RU");
}

export type CountryDynamicFaqStrings = {
  dynFaqQ1: string; dynFaqA1: string;
  dynFaqQ2: string; dynFaqA2: string;
  dynFaqQ3: string; dynFaqA3: string;
  dynFaqQ4: string; dynFaqA4: string;
  dynFaqQ5: string; dynFaqA5: string;
};

export function buildCountryDynamicFaqItems(
  countrySlug: string,
  countryName: string,
  cities: CityWithMinRent[],
  t: CountryDynamicFaqStrings,
): FaqItem[] {
  if (!cities.length) return [];

  // Находим город с наименьшим min_rent как «самый дешёвый».
  const cheapest = cities.reduce((prev, cur) =>
    cur.min_rent > 0 && (prev.min_rent === 0 || cur.min_rent < prev.min_rent)
      ? cur
      : prev,
  );

  const sub = (tmpl: string) =>
    tmpl
      // {country} остаётся именительным — используют шаблоны en/uz, где падеж не нужен.
      .replace(/\{country\}/g, countryName)
      // Падежные формы для русских шаблонов (см. lib/country-prepositional.ts):
      // {countryIn} — «в Грузии»/«на Кипре», {countryTo} — «в Грузию»/«на Кипр»,
      // {countryOf} — «Грузии»/«Кипра» без предлога («города {countryOf}»).
      .replace(/\{countryIn\}/g, countryIn(countrySlug, countryName))
      .replace(/\{countryTo\}/g, countryTo(countrySlug, countryName))
      .replace(/\{countryOf\}/g, countryOf(countrySlug, countryName))
      .replace(/\{count\}/g, String(cities.length))
      // {directions} — «1 направление» / «3 направления» / «5 направлений»
      // (русские шаблоны; раньше «{count} направлений» не склонялось).
      .replace(
        /\{directions\}/g,
        `${cities.length} ${pluralRu(cities.length, "направление", "направления", "направлений")}`,
      )
      .replace(/\{cheapestCity\}/g, cheapest.name_ru)
      .replace(/\{cheapestBudget\}/g, fmt(cheapest.min_rent));

  // R-23 (SEO-аудит 2026-11-30): вопросы 3-5 (виза / «где безопаснее» / «как
  // выбрать город») были шаблонами-заглушками без данных — ответ не отвечал на
  // вопрос (Q4 вообще про безопасность отвечал рейтингом сложности). Убраны
  // и из видимого блока, и из JSON-LD. Визовый ответ страны дает CountryFAQ
  // (visa_note конкретной страны). Ключи dynFaqQ3..5 в messages оставлены
  // неиспользуемыми, чтобы не трогать en/uz-файлы.
  return [
    { q: sub(t.dynFaqQ1), a: sub(t.dynFaqA1) },
    { q: sub(t.dynFaqQ2), a: sub(t.dynFaqA2) },
  ];
}

export function CountryDynamicFAQ({
  items,
  eyebrow,
  title,
}: {
  items: FaqItem[];
  eyebrow: string;
  title: string;
}) {
  if (!items.length) return null;

  return (
    <section className="max-w-4xl mx-auto px-6 pt-14 md:pt-20">
      <span className="eyebrow">{eyebrow}</span>
      <h2 className="font-serif text-3xl md:text-5xl text-cream mt-6 mb-10 text-balance">
        {title}
      </h2>
      <div className="space-y-3">
        {items.map((item, i) => (
          <details
            key={i}
            className="group rounded-3xl bg-surface border hairline overflow-hidden open:border-copper/30 open:bg-surface-elevated transition"
          >
            <summary className="cursor-pointer flex items-center justify-between gap-4 px-6 py-5 list-none [&::-webkit-details-marker]:hidden">
              <span className="text-cream font-medium text-base md:text-lg text-pretty">
                {typo(item.q)}
              </span>
              <span
                className="text-copper text-2xl leading-none transition-transform group-open:rotate-45 shrink-0"
                aria-hidden
              >
                +
              </span>
            </summary>
            <div className="px-6 pb-6 text-brandy/90 leading-relaxed text-pretty">
              {typo(item.a)}
            </div>
          </details>
        ))}
      </div>
    </section>
  );
}
