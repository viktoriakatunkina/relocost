import type { FaqItem } from "@/components/FaqSchema";

// Достаёт вопросы-ответы из секции "## Часто задаваемые вопросы" / "## FAQ"
// в теле статьи блога — 2026-09-29, GEO/AEO-правка: у 438 из 1000
// опубликованных статей уже есть такая секция в тексте (написана авторами
// контента), но нигде не было FAQPage-разметки для неё — ни AI-движки, ни
// Google не могли вытащить эти пары как структурированные факты. Формат в
// content_md стабильный: "**Вопрос?**" на отдельной строке, затем один или
// несколько абзацев ответа до следующего "**" или "##".
// 2026-11-16 (GEO/AEO-аудит): расширили список принятых заголовков — узкий
// поиск по 70 топовым по трафику статьям нашёл статьи с точно таким же
// форматом Q&A, но под заголовком "## Частые вопросы" (60 статей, часто со
// свободным суффиксом — "Частые вопросы о жизни в Бишкеке") или "## FAQ:
// часто задаваемые вопросы[...]" (10 статей, иногда с суффиксом "о переезде
// в Краснодар" и т.п.) — обе формы не матчились старым регекспом (точное
// совпадение всей строки), и готовый FAQ-контент молча терял
// FAQPage-разметку. «Частые вопросы» — синоним «Часто задаваемые вопросы» в
// разговорном русском, тот же смысл, тот же формат тела.
// ВАЖНО: суффикс после "Частые вопросы" — [ \t]+, НЕ \s+. \s включает "\n",
// и с ним (?:\s+.+)? утекал через пустую строку на следующую строку текста
// (например "**Нужна ли виза...**") и съедал её как часть заголовка —
// терялся самый первый вопрос секции. Обнаружено 2026-11-16 при добавлении
// FAQ в pereezd-v-yuar-dlya-rossiyan-2026 (4 вопроса вместо 5).
const FAQ_HEADING =
  /^##\s+(?:Часто задаваемые вопросы|Частые вопросы(?:[ \t]+.+)?|FAQ(?::.*)?|Вопросы и ответы|Frequently Asked Questions)\s*$/im;

// Для JSON-LD текст должен быть читаемым без рендера markdown — ссылки вида
// "[калькулятор Relocost](/)" превращаем в просто "калькулятор Relocost".
function stripMarkdown(text: string): string {
  return text
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
}

export function extractBlogFaqItems(contentMd: string): FaqItem[] {
  const headingMatch = FAQ_HEADING.exec(contentMd);
  if (!headingMatch) return [];

  const afterHeading = contentMd.slice(headingMatch.index + headingMatch[0].length);
  const nextHeadingIdx = afterHeading.search(/^##\s+/m);
  // 2026-11-16: некоторые статьи не ставят следующий "##" сразу после FAQ —
  // между последним ответом и разделом "Читайте также" стоит только
  // горизонтальная линия "---", и CTA-абзац перед ней раньше утекал в текст
  // последнего ответа. Режем секцию по тому, что встретится раньше.
  const hrIdx = afterHeading.search(/^-{3,}\s*$/m);
  const candidates = [nextHeadingIdx, hrIdx].filter((i) => i !== -1);
  const cutIdx = candidates.length ? Math.min(...candidates) : -1;
  const section = cutIdx === -1 ? afterHeading : afterHeading.slice(0, cutIdx);

  const items: FaqItem[] = [];
  // Разбиваем по жирным строкам-вопросам: "**...**" на отдельной строке.
  const parts = section.split(/^\*\*(.+?)\*\*\s*$/m);
  // parts: [preamble, q1, answerBlock1, q2, answerBlock2, ...]
  for (let i = 1; i < parts.length; i += 2) {
    const q = parts[i]?.trim();
    const a = parts[i + 1]?.trim();
    if (q && a) items.push({ q: stripMarkdown(q), a: stripMarkdown(a) });
  }
  return items;
}
