// Общая логика R-03: классификация статуса «иностранный агент» в тексте статьи.
// ВАЖНО: в JS \w не матчит кириллицу, поэтому везде [а-яё].
export const CELEBRITY_SLUGS = [
  "gde-zhivet-makarevich-2026", "gde-zhivet-meladze-2026", "gde-zhivet-monetochka-2026",
  "gde-zhivet-noize-mc-2026", "gde-zhivet-poperechnyy-2026", "gde-zhivet-shenderovich-2026",
  "gde-zhivet-slepakov-2026", "gde-zhivet-troitskiy-2026", "gde-zhivet-zemfira-2026",
  "gde-zhivut-pugacheva-i-galkin-2026",
];

const MENTION_RE = /иностранн[а-яё]*\s+агент|иноагент/i;
// формальная плашка: «ДАННОЕ СООБЩЕНИЕ (МАТЕРИАЛ) СОЗДАНО И (ИЛИ) РАСПРОСТРАНЕНО ИНОСТРАННЫМ АГЕНТОМ…» / «ИНОСТРАННЫЙ АГЕНТ …»
const PLAQUE_RE = /создан[а-яё]*\s+и\s*\(или\)\s+распространен[а-яё]*\s+иностранн[а-яё]*\s+агент|ИНОСТРАННЫЙ\s+АГЕНТ|\(внесен[а-яё]*\s+Минюст/;
// явное ОТРИЦАНИЕ: «Признан ли X иностранным агентом? Нет…» / «не получил статус «иностранного агента»»
const DENIAL_RES = [
  /Признан[а-яё]*\s+ли\s[^?\n]*\?\*{0,2}\s*Нет[^\n]*/gi,
  /не\s+получил[а-яё]*\s+статус[^.\n]*иностранн[а-яё]*\s+агент[^.\n]*/gi,
];

export function classifyAgentStatus(md) {
  const text = md || "";
  const plaque = PLAQUE_RE.test(text);
  let stripped = text;
  for (const re of DENIAL_RES) stripped = stripped.replace(re, " ");
  const anyMention = MENTION_RE.test(text);
  const affirmativeMention = MENTION_RE.test(stripped);
  const denied = anyMention && !affirmativeMention;
  let level;
  if (plaque) level = "PLAQUE";
  else if (affirmativeMention) level = "MENTION_ONLY";
  else if (denied) level = "DENIED_IN_TEXT";
  else level = "NONE";
  const idx = affirmativeMention ? stripped.search(MENTION_RE) : -1;
  return { level, plaque, affirmativeMention, denied, firstMentionAt: idx, snippet: idx >= 0 ? stripped.slice(Math.max(0, idx - 50), idx + 110).replace(/\n/g, " ") : "" };
}
export const wordCount = (md) => ((md || "").match(/[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu) || []).length;
