// ============================================================
// Relocost.ru — R-05 (SEO-аудит 2026-11-30): дисклеймер для личных историй от 1-го лица.
//
// Правило CLAUDE.md («Контентная честность»): истории от первого лица без реального человека
// обязаны открываться дисклеймером «иллюстративный композит».
//
// Что делает:
//   1. Читает ВСЕ статьи blog_posts постранично (.order('id'), по 200, пауза 300 мс).
//   2. Определяет «личную историю» ПО ТЕКСТУ (не по slug): в первых ~500 символах тела
//      (без H1-строки) глагол 1-го лица («Я переехал/переехала…», «Мы переехали…») либо
//      «Мне NN …» в первых 1500 символах. Явные ложные срабатывания — в EXCLUDE_NOT_STORY.
//   3. Пропускает статьи, где уже есть «композит»/«иллюстративн» (идемпотентность),
//      и статьи с признаками РЕАЛЬНОГО интервью/согласия (помечает в отчёте).
//   4. Добавляет в начало content_md одну строку курсивом + пустую строку
//      (если тело начинается с «# H1» — сразу после H1).
//   5. Пишет scripts/pack1/first-person-stories.txt (slug + первая строка-цитата) — всегда.
//
// Запуск:
//   node scripts/pack1/add-composite-disclaimer.mjs            # dry-run (по умолчанию)
//   node scripts/pack1/add-composite-disclaimer.mjs --apply    # запись (бэкап + проверка «не изменилось»)
// ============================================================
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { APPLY, modeBanner, fetchAllPosts, guardedPatch } from "./_lib.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const DISCLAIMER =
  "*Это иллюстративный композит по открытым данным и опыту переехавших, а не рассказ реального человека.*";
const HAS_DISCLAIMER = /композит|иллюстративн/i;

// Признаки реального интервью / согласия реального человека (узкие: «интервью в Сохнуте» — не то).
const REAL_PERSON = new RegExp(
  [
    "интервью\\s+с\\s+(?!консул|посольств|сотрудник|инспектор)",
    "имя\\s+(?:героя\\s+|героини\\s+)?изменено",
    "имена\\s+изменены",
    "публикуется\\s+с\\s+(?:согласия|разрешения)",
    "с\\s+согласия\\s+(?:героя|героини|автора|рассказчика|рассказчицы)",
  ].join("|"),
  "i",
);

// Ручной разбор 2026-12-01: это НЕ личные истории — «я» в цитатах/гипотетических вопросах.
const EXCLUDE_NOT_STORY = new Set([
  "pereezd-s-ipotekoy-rossii-2026",
  "psihologiya-pervogo-goda-za-rubezhom-2026",
  "pensionnye-nakopleniya-pri-pereezde-2026",
  "udalennaya-rabota-i-nalogovoe-pravo-za-rubezhom-2026",
  "psikhologo-pereezd-kak-adaptirovat-2026",
]);

const V =
  "(?:переех|перебра|уех|уед|жив|прож|провел|провёл|реши|работа|купи|сня|получи|откры|верну|перевез|попал|приех|приед|прилет|улет|поеха|репатри|написал|сказал|ушел|ушёл|остал|занимаюсь|занималась|занимался|пишу|сидел|сидела)";
const P1 = new RegExp(`(?<![а-яёА-ЯЁ«"])(?:Я|Мы|я|мы)\\s+(?:[а-яё]+\\s+){0,2}${V}`);
const AGE = /(?<![а-яё])(?:Мне|Нам)\s+\d{2}/;

function bodyWithoutH1(md) {
  return md.replace(/^\s*#[^\n]*\n/, "");
}
export function isFirstPersonStory(md) {
  const body = bodyWithoutH1(md || "");
  return P1.test(body.slice(0, 500)) || AGE.test(body.slice(0, 1500));
}
function firstQuote(md) {
  const line = bodyWithoutH1(md).split("\n").map((l) => l.trim()).find((l) => l && !l.startsWith("#")) || "";
  return line.length > 160 ? line.slice(0, 160) + "…" : line;
}
export function withDisclaimer(md) {
  const m = md.match(/^(\s*#[^\n]*\n)([\s\S]*)$/);
  if (m) return `${m[1]}\n${DISCLAIMER}\n\n${m[2].replace(/^\s+/, "")}`;
  return `${DISCLAIMER}\n\n${md.replace(/^\s+/, "")}`;
}

console.log(modeBanner());
console.log("Читаю blog_posts (постранично, последовательно)…");
const posts = await fetchAllPosts("id,slug,content_md,published");
console.log(`Всего статей: ${posts.length}`);

const stories = [];
const toPatch = [];
const skipped = [];
for (const p of posts) {
  if (!isFirstPersonStory(p.content_md)) continue;
  if (EXCLUDE_NOT_STORY.has(p.slug)) {
    skipped.push({ slug: p.slug, why: "ручное исключение: «я» в цитате/гипотетическом вопросе, не рассказ" });
    continue;
  }
  stories.push(p);
  if (HAS_DISCLAIMER.test(p.content_md)) {
    skipped.push({ slug: p.slug, why: "дисклеймер уже есть (композит/иллюстративн)" });
  } else if (REAL_PERSON.test(p.content_md)) {
    skipped.push({ slug: p.slug, why: "ПРИЗНАКИ РЕАЛЬНОГО ИНТЕРВЬЮ/СОГЛАСИЯ — нужен ручной разбор" });
  } else {
    toPatch.push(p);
  }
}

// Список историй — всегда (локальный файл, не БД).
const listTxt =
  `# Статьи-«личные истории от первого лица» (R-05), найдено по тексту. Сформировано ${new Date().toISOString().slice(0, 10)}\n` +
  `# формат: slug | published | первая строка\n\n` +
  stories
    .sort((a, b) => a.slug.localeCompare(b.slug))
    .map((p) => `${p.slug} | ${p.published ? "published" : "unpublished"} | ${firstQuote(p.content_md)}`)
    .join("\n") +
  "\n";
fs.writeFileSync(path.join(HERE, "first-person-stories.txt"), listTxt);

console.log(`\nНайдено личных историй: ${stories.length} (опубликовано ${stories.filter((p) => p.published).length})`);
console.log(`Будет затронуто (нужен дисклеймер): ${toPatch.length} (опубликовано ${toPatch.filter((p) => p.published).length})`);
console.log(`Пропущено: ${skipped.length}`);
for (const s of skipped) console.log(`  - ${s.slug}: ${s.why}`);

console.log("\nПримеры «было → стало» (первые 5):");
for (const p of toPatch.slice(0, 5)) {
  const after = withDisclaimer(p.content_md);
  console.log(`\n[${p.slug}]\n  БЫЛО:  ${p.content_md.slice(0, 110).replace(/\n/g, "⏎")}…\n  СТАЛО: ${after.slice(0, 220).replace(/\n/g, "⏎")}…`);
}

if (!APPLY) {
  console.log("\nDRY-RUN завершён, в базу ничего не записано. Список: scripts/pack1/first-person-stories.txt");
  process.exit(0);
}

let ok = 0, fail = 0;
for (const p of toPatch) {
  const r = await guardedPatch({
    backupName: `disclaimer-${p.slug}`,
    row: p,
    patch: { content_md: withDisclaimer(p.content_md) },
  });
  if (r.ok) ok++; else { fail++; console.log(`  ПРОПУСК ${p.slug}: ${r.reason}`); }
}
console.log(`\nAPPLY: записано ${ok}, не записано ${fail}`);
