// ============================================================
// Relocost.ru — чинит дублирование H1/H2 в начале статей блога.
//
// Проблема (находка forensic SEO-аудита блога, отложенная ранее;
// переисследована и подтверждена 2026-11-12 — исходные детали аудита на
// диске не сохранились, паттерн восстановлен заново прямым запросом к
// живой Supabase):
//
//   Страница /blog/[slug] (app/[locale]/blog/[slug]/page.tsx) рендерит
//   заголовок статьи как <h1> из колонки `title` ОТДЕЛЬНО от тела статьи
//   (displayTitle, строка ~511). Тело статьи (`content_md`) рендерится
//   через react-markdown чуть ниже. У значительной части статей
//   content_md НАЧИНАЕТСЯ с markdown-заголовка ("# ..." или "## ..."),
//   текст которого полностью или почти полностью повторяет `title`.
//   Для "# "-варианта markdownComponents.h1 уже понижает тег до <h2>
//   (правка 2026-09-22, см. комментарий в page.tsx) — это чинит
//   ВАЛИДНОСТЬ HTML (один <h1> на странице), но НЕ чинит дублирование
//   ТЕКСТА: читатель и поисковый бот всё равно видят большой серийный
//   <h1>-заголовок статьи, а сразу под ним — второй заголовок (<h2>,
//   независимо от того, был он "#" или "##" в markdown) с тем же самым
//   текстом. Это и есть "дублирование H1/H2".
//
// Проверено на выборке 30 новейших статей (2026-11-12): 24/30 — точное
// совпадение первого заголовка content_md с title. На полном скане 2216
// опубликованных статей (select id,slug,title,content_md батчами по 200,
// без select * по всем колонкам):
//   - 540 статей — ПЕРВЫЙ заголовок content_md текстуально ИДЕНТИЧЕН title
//     после нормализации (регистр/пунктуация/₽→рублей); 403 из них — "# ",
//     137 — "## ".
//   - 36 статей — "близкий" дубль: заголовок — усечённая/слегка иначе
//     оформленная версия того же title (например, title оканчивается на
//     "2026", заголовок — без года; или наоборот длиннее на одно слово) —
//     тот же баг, видно глазами, что это один и тот же заголовок.
//   Итого затронуто (безопасно фиксируется этим скриптом): 576 статей.
//
//   Отдельно найдено ещё ~905 статей, где первый заголовок content_md
//   ЕСТЬ, но текстуально заметно отличается от title (парафраз той же
//   темы, не точный дубль — например title "Турция vs Грузия для
//   переезда 2026: сравнение налогов; визы; стоимости жизни — кому что
//   подойдет" против заголовка в тексте "Турция vs Грузия для переезда
//   2026: кому что"). Это другая, более мягкая проблема (семантическая
//   избыточность заголовка, не буквальное дублирование текста) — риск
//   автоматического удаления выше (можно потерять уточнение темы, которого
//   нет в title), и она НЕ фиксится этим скриптом. Осталась как находка
//   для отдельного решения Виктории, см. финальный отчёт.
//
// Фикс: удаляем ИЗ content_md только первую строку (сам markdown-
// заголовок) + последующие пустые строки до начала реального текста.
// Остальной текст статьи не трогаем ни на символ. Так как <h1> из title
// уже рендерится шаблоном страницы, статья не остаётся без заголовка —
// просто убирается дубль.
//
// Запуск:
//   node scripts/fix-blog-h1h2-duplication-nov2026.mjs            # dry-run (по умолчанию)
//   node scripts/fix-blog-h1h2-duplication-nov2026.mjs --dry-run  # то же явно
//   node scripts/fix-blog-h1h2-duplication-nov2026.mjs --live     # реальные PATCH, батчами по 50
// ============================================================
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const HOME = os.homedir();
const SB_URL = fs.readFileSync(path.join(HOME, ".relocost/supabase_url"), "utf8").trim();
const SB_KEY = fs
  .readFileSync(path.join(HOME, ".relocost/supabase_service_role_key"), "utf8")
  .trim();
const headers = {
  apikey: SB_KEY,
  Authorization: `Bearer ${SB_KEY}`,
  "Content-Type": "application/json",
  Prefer: "return=representation",
};

const LIVE = process.argv.includes("--live");
console.log(LIVE ? "LIVE — will PATCH content_md" : "DRY RUN — no writes (pass --live to apply)");

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function fetchWithRetry(url, opts, retries = 4, backoffMs = 1500) {
  for (let attempt = 1; attempt <= retries; attempt++) {
    const res = await fetch(url, opts);
    if (res.ok) return res;
    const body = await res.text();
    console.error(`  attempt ${attempt}/${retries} failed: ${res.status} ${body.slice(0, 300)}`);
    if (attempt < retries) await sleep(backoffMs * attempt);
    else throw new Error(`Giving up after ${retries} attempts: ${res.status}`);
  }
}

// Узкий select (id,slug,title,content_md — НЕ select *), пагинация по 200,
// а не один запрос на все 2216 статей разом.
async function fetchAllPublished() {
  const all = [];
  let offset = 0;
  const PAGE = 200;
  for (;;) {
    const res = await fetchWithRetry(
      `${SB_URL}/rest/v1/blog_posts?select=id,slug,title,content_md&published=eq.true&order=id.asc&offset=${offset}&limit=${PAGE}`,
      { headers },
    );
    const rows = await res.json();
    all.push(...rows);
    if (rows.length < PAGE) break;
    offset += PAGE;
  }
  return all;
}

function firstHeadingInfo(md) {
  const lines = md.split("\n");
  let idx = 0;
  while (idx < lines.length && lines[idx].trim() === "") idx++;
  if (idx >= lines.length) return null;
  const m = lines[idx].match(/^(#{1,3})\s+(.+?)\s*$/);
  if (!m) return null;
  let endIdx = idx + 1;
  while (endIdx < lines.length && lines[endIdx].trim() === "") endIdx++;
  return { level: m[1].length, text: m[2].trim(), startLineIdx: idx, bodyStartLineIdx: endIdx };
}

function normalize(s) {
  return s
    .toLowerCase()
    .replace(/₽/g, "рублей")
    .replace(/[«»"'.,!?:;—–\-()]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function classifyDuplicate(headingText, title) {
  const h = normalize(headingText);
  const t = normalize(title);
  if (h === t) return "exact";
  if (h.length > 0 && t.length > 0) {
    const longer = h.length >= t.length ? h : t;
    const shorter = h.length >= t.length ? t : h;
    if (longer.includes(shorter) && shorter.length / longer.length > 0.8) return "close";
  }
  return null;
}

// Удаляет первую строку (markdown-заголовок) + последующие пустые строки.
// Остальной текст — без изменений, посимвольно.
function stripLeadingHeading(md, info) {
  const lines = md.split("\n");
  const rest = lines.slice(info.bodyStartLineIdx);
  return rest.join("\n");
}

console.log("Загружаем опубликованные статьи блога (id,slug,title,content_md)...");
const posts = await fetchAllPublished();
console.log(`Загружено: ${posts.length}`);

const updates = []; // { id, slug, before150, after150, kind, level, content_md }
let noHeading = 0;
let differs = 0;

for (const p of posts) {
  const md = p.content_md || "";
  const info = firstHeadingInfo(md);
  if (!info) {
    noHeading++;
    continue;
  }
  const kind = classifyDuplicate(info.text, p.title);
  if (!kind) {
    differs++;
    continue;
  }
  const newMd = stripLeadingHeading(md, info);
  updates.push({
    id: p.id,
    slug: p.slug,
    title: p.title,
    kind,
    level: info.level,
    before150: md.slice(0, 150),
    after150: newMd.slice(0, 150),
    content_md: newMd,
  });
}

const exactCount = updates.filter((u) => u.kind === "exact").length;
const closeCount = updates.filter((u) => u.kind === "close").length;

console.log(`\n=== Сводка ===`);
console.log(`Всего опубликованных статей: ${posts.length}`);
console.log(`Затронуто (к фиксу): ${updates.length}  (exact: ${exactCount}, close: ${closeCount})`);
console.log(`Без заголовка в начале content_md (не затронуты): ${noHeading}`);
console.log(`Есть заголовок, но текст заметно отличается от title (не трогаем, отдельная проблема): ${differs}`);

console.log(`\n=== Примеры до/после (первые 18) ===`);
for (const u of updates.slice(0, 18)) {
  console.log(`\n--- [${u.kind}, h${u.level}] ${u.slug}`);
  console.log(`title:  ${u.title}`);
  console.log(`ДО:     ${JSON.stringify(u.before150)}`);
  console.log(`ПОСЛЕ:  ${JSON.stringify(u.after150)}`);
}

if (!LIVE) {
  console.log(`\nDRY RUN: к записи ${updates.length} статей. Ничего не записано — повторите с --live.`);
  process.exit(0);
}

// Бэкап перед живой записью — тот же паттерн, что в других fix-* скриптах
// этого проекта (~/.relocost/*-backup-*.json), для ручного восстановления.
const backupPath = path.join(
  HOME,
  `.relocost/blog-h1h2-dup-fix-backup-${new Date().toISOString().replace(/[:.]/g, "-")}.json`,
);
fs.writeFileSync(
  backupPath,
  JSON.stringify(
    updates.map((u) => ({ id: u.id, slug: u.slug, before150: u.before150 })),
    null,
    2,
  ),
);
console.log(`\nБэкап (первые 150 симв. "до" на каждую статью) записан: ${backupPath}`);
console.log(`Примечание: полный бэкап content_md НЕ делаем здесь — удаляется только первая строка`);
console.log(`заголовка, остальной текст статьи идентичен; оригинал легко восстановить, вернув`);
console.log(`строку "${"#".repeat(1)}/${"#".repeat(2)} <title>" + пустую строку перед текущим content_md.`);

console.log(`\nЗапись ${updates.length} статей батчами по 50...`);
const BATCH_SIZE = 50;
let written = 0;
for (let i = 0; i < updates.length; i += BATCH_SIZE) {
  const batch = updates.slice(i, i + BATCH_SIZE);
  const batchNum = Math.floor(i / BATCH_SIZE) + 1;
  const totalBatches = Math.ceil(updates.length / BATCH_SIZE);
  console.log(`\nБатч ${batchNum}/${totalBatches} (${batch.length} статей)...`);
  for (const u of batch) {
    const res = await fetchWithRetry(`${SB_URL}/rest/v1/blog_posts?id=eq.${u.id}`, {
      method: "PATCH",
      headers,
      body: JSON.stringify({ content_md: u.content_md }),
    });
    const rows = await res.json();
    if (!rows.length) throw new Error(`update ${u.slug}: no rows returned`);
    written++;
    await sleep(60);
  }
  console.log(`  батч ${batchNum} готов. Записано всего: ${written}/${updates.length}`);
  console.log(`  примеры из батча для живой проверки: ${batch.slice(0, 3).map((u) => u.slug).join(", ")}`);
}
console.log(`\n✓ Записано статей: ${written}/${updates.length}`);
