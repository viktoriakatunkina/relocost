// Доп. вопросы для FAQPage на странице города — GEO/AEO-аудит 2026-11-16:
// рендерился всего 2 вопроса (faqQ4/Q5 из CityDynamicFAQ), ручные 6 вопросов
// из CITY_CONTENT.faq (lib/cities-content.ts) никогда не рендерились
// (CityFAQ.tsx был мёртвым кодом — не импортировался ни на одной странице).
// Эти 3 шаблона — узкие, разговорные long-tail вопросы (виза/валюта/язык),
// собранные ТОЛЬКО из уже существующих проверенных данных (lib/visa.ts,
// City.currency, City.language, difficulty_breakdown.language) — без
// придумывания новых фактов. Намеренно НЕ трогаем точный бюджет/аренду
// (faqQ1-Q3 в messages/*.json) — они убраны из вывода 2026-09-09 сознательно,
// чтобы не убивать мотивацию покупать платный пакет «Бюджет» (99₽), это
// отдельное решение Виктории, не меняем его здесь молча.
import type { City } from "./types";
import type { CityContent } from "./cities-content";
import { currencyLabel } from "./currency";
import { getVisaFacts } from "./visa";
import { countryTo } from "./country-prepositional";

type FaqItem = { q: string; a: string };

// Вопрос «нужна ли виза для въезда» (для дедупа ручных вопросов
// CITY_CONTENT.faq и вопроса из lib/visa.ts — на странице города должен быть
// ровно один такой вопрос). Намеренно узкий: вопросы про тип визы, стоимость,
// nomad/D7/рабочую визу и т.п. отдельные по смыслу и не отбрасываются.
export function isVisaFaqQuestion(q: string): boolean {
  return /нужн\S*\s+ли\s.*виз|без\s*виз|как\s+с\s+виз/i.test(q);
}

function formatRuDate(iso: string): string {
  const [y, m, d] = iso.split("-");
  return `${d}.${m}.${y}`;
}

// Лowercase — везде используется в середине предложения («...учить
// армянский...», «...знать испанский...»), а в БД название языка хранится
// с большой буквы («Армянский, русский»).
function primaryLanguage(language: string | null): string {
  if (!language) return "местный язык";
  const first = language.split(",")[0].trim();
  return first ? first[0].toLowerCase() + first.slice(1) : first;
}

// Страны, у которых в комментариях VISA_BY_COUNTRY (lib/visa.ts) отмечены
// оговорки: источники противоречат друг другу (Камбоджа, Руанда), недавно
// менялся режим или нужен электронный документ заранее (QazETA, ETA-IL, K-ETA,
// e-visa, eTA), либо статус уже ошибочно менялся (Албания). Бинарное
// «виза не нужна»/«нужна» тут может ввести в заблуждение, поэтому для них
// ответ нейтральный: отсылка к официальному источнику и дате проверки.
const VISA_FAQ_CAVEAT_COUNTRIES = new Set<string>([
  "albania",
  "azerbaijan",
  "bahrain",
  "cambodia",
  "china",
  "israel",
  "jordan",
  "kazakhstan",
  "rwanda",
  "saudi-arabia",
  "south-korea",
  "sri-lanka",
  "sri_lanka",
  "tanzania",
  "thailand",
  "vietnam",
]);

/** true, если по стране нельзя давать однозначное «виза не нужна»/«нужна» (недавние изменения режима, e-разрешения). */
export function hasVisaCaveat(countrySlug: string): boolean {
  return VISA_FAQ_CAVEAT_COUNTRIES.has(countrySlug);
}

// Визовый вопрос города — только из lib/visa.ts, НЕ требует CITY_CONTENT
// (работает для всех зарубежных городов, у которых есть сверенный источник).
export function buildCityVisaFaq(
  city: Pick<City, "is_foreign" | "country_slug" | "country_ru">,
  cases: { cityIn: string },
): FaqItem[] {
  const items: FaqItem[] = [];
  const { cityIn } = cases;

  // Только для зарубежных городов — для России вопрос не имеет смысла.
  // R-22 (SEO-аудит 2026-11-30): ответ строится ТОЛЬКО из lib/visa.ts (статус +
  // источник + дата проверки). Если у страны нет сверенного источника —
  // вопрос не показываем вовсе (раньше был шаблон «виза или безвиз или виза по
  // прилету», в том числе для стран, где по прилету визы нет).
  const visaFacts = city.is_foreign ? getVisaFacts(city.country_slug) : null;
  if (visaFacts) {
    const countryPhrase = countryTo(city.country_slug, city.country_ru);
    const check = `Условия меняются — актуальные правила смотрите на официальном источнике (${visaFacts.sourceUrl}), данные проверены ${formatRuDate(visaFacts.verifiedAt)}.`;
    const hasCaveat = hasVisaCaveat(city.country_slug);
    items.push({
      q: `Нужна ли россиянам виза для жизни ${cityIn}?`,
      a: hasCaveat
        ? `Условия въезда ${countryPhrase} для граждан России зависят от цели и срока поездки и могут включать электронное разрешение или регистрацию заранее, поэтому однозначного ответа «да» или «нет» мы здесь не даем. Тип визы, сроки и шаги смотрите в разделе «Виза» на этой странице. ${check}`
        : visaFacts.status === "visa_free"
          ? `Для въезда ${countryPhrase} гражданам России виза заранее не нужна. Это относится к въезду; условия долгосрочного проживания — отдельный вопрос, шаги смотрите в разделе «Виза» на этой странице. ${check}`
          : `Да, для въезда ${countryPhrase} гражданам России нужна виза, оформлять ее нужно заранее. Тип визы, сроки и список документов смотрите в разделе «Виза» на этой странице. ${check}`,
    });
  }

  return items;
}

export function buildCityFaqExtra(
  city: Pick<
    City,
    "is_foreign" | "country_slug" | "country_ru" | "currency" | "language"
  >,
  content: Pick<CityContent, "difficulty_breakdown">,
  cases: { cityIn: string },
): FaqItem[] {
  const items: FaqItem[] = [];
  const { cityIn } = cases;

  // --- Валюта (только для зарубежных городов — для России это рубль,
  // вопрос неинформативен). ---
  if (city.is_foreign && city.currency) {
    items.push({
      q: `Какая валюта используется ${cityIn}?`,
      a: `${cityIn[0].toUpperCase()}${cityIn.slice(1)} в ходу ${currencyLabel(
        city.currency,
      )}. Цены на этой странице уже пересчитаны в рубли по курсу ЦБ — конвертировать вручную не нужно.`,
    });
  }

  // --- Языковой барьер (для всех городов, включая российские). ---
  const langScore = content.difficulty_breakdown?.language ?? null;
  if (langScore != null) {
    const lang = primaryLanguage(city.language);
    const isRussianSpeaking = !city.is_foreign || lang.toLowerCase() === "русский";
    let answer: string;
    if (isRussianSpeaking) {
      answer = `Нет, языкового барьера нет: ${cityIn} говорят по-русски, специально учить ничего не нужно.`;
    } else if (langScore <= 2) {
      answer = `Нет, язык — не барьер: по шкале сложности Relocost это ${langScore}/5. Специально учить ${lang} для переезда не обязательно — в быту обычно хватает русского и/или английского.`;
    } else if (langScore === 3) {
      answer = `Отчасти: по шкале сложности Relocost язык ${cityIn} оценён на ${langScore}/5. Базовый ${lang} или английский облегчат бытовые вопросы, но полностью без них не обойтись.`;
    } else {
      answer = `Да, языковой барьер ощутимый: по шкале сложности Relocost — ${langScore}/5. Стоит выучить хотя бы разговорный ${lang} заранее или рассчитывать на переводчик и приложения.`;
    }
    items.push({
      q: `Нужно ли знать ${lang} для жизни ${cityIn}?`,
      a: answer,
    });
  }

  return items;
}
