// Блог: 10 статей "где живет [блогер/звезда]" — связка медийной персоны с
// конкретным городом Relocost, естественно ведущая к калькулятору бюджета
// переезда в тот же город. 2026-11-16, задача Виктории по итогам отдельного
// исследования спроса (WebSearch + проверка покрытия городов/блога).
//
// Почему эти 10 и почему именно так:
// - Тег у всех десяти — "Стоимость жизни": тот же приоритетный кластер, что
//   у "болей релокантов" (см. seed-5-blog-chto-ostaetsya-v-rossii-nov2026.mjs
//   и правило в CLAUDE.md "Контент-стратегия блога — приоритет темам").
// - В отличие от того скрипта, здесь city_id у каждой статьи — РЕАЛЬНЫЙ
//   (не null): город — не иллюстрация к боли, а сама тема статьи (куда
//   переехала конкретная персона), поэтому естественно привязываем статью к
//   денежной странице /city/[slug] через саму схему блога (связанные посты,
//   "Читайте также" на странице города и т.п.), а не только через inline-CTA.
// - Инлайн-калькулятор (маркер ```calc```, см. components/blog/
//   InlineCityCalculator.tsx) у каждой статьи — на тот же city_id, что и сама
//   статья (не на посторонний город-иллюстрацию, как в болевом кластере).
// - Факты о месте жительства — только из публичных заявлений самих персон
//   или прямых цитат крупных СМИ (Meduza, 360.ru, news.ru, Новая газета
//   Европа, aif.ru и т.п.), проверено WebSearch 2026-11-16. Там, где
//   источники расходятся (Пугачева/Галкин — Кипр vs слухи о Болгарии;
//   Земфира — Париж vs отдельная заметка о Лондоне; Макаревич — Нетания vs
//   Кесария), текст прямо использует формулировки "по последним данным"/
//   "по большинству источников", а не выдает единственную версию как
//   стопроцентный факт. Персоны с неподтвержденным или противоречивым
//   текущим городом (Моргенштерн, Face, Дудь, Кац, Варламов) НЕ включены —
//   см. отдельный разведывательный отчет той же сессии.
// - Все 9 city slug (Вильнюс встречается два раза — Монеточка и Noize MC)
//   проверены точечным select по cities перед записью скрипта — существуют,
//   у каждого есть цены по категориям rent/food в таблице prices.
// - cover_url оставлен null — slug статей не содержит ключевых слов города
//   (в отличие от "pereezd-v-tbilisi..."), поэтому автоматический keyword-
//   fallback на Unsplash (lib/blog.ts COVER_KEYWORD_PHOTOS) не сработает;
//   BlogCard покажет градиентный фоллбэк (coverGradient) — это штатное
//   поведение для статей без фото, не костыль этого скрипта. Можно донести
//   реальные фото городов отдельным скриптом позже, если понадобится.
//
// Формат локального .md — тот же, что у предыдущих волн (SEO_TITLE/
// SEO_DESCRIPTION/READ_TIME + ---CONTENT---), парсер идентичен
// scripts/seed-5-blog-chto-ostaetsya-v-rossii-nov2026.mjs.
//
// Запуск: node scripts/seed-10-blog-celebrities-cities-nov2026.mjs           (dry-run)
//         node scripts/seed-10-blog-celebrities-cities-nov2026.mjs --live    (реальная запись, по одной строке)
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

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

const __filename = fileURLToPath(import.meta.url);
const ROOT = path.resolve(path.dirname(__filename), "..");
const BLOG_DIR = path.join(ROOT, "content", "blog");

const LIVE = process.argv.includes("--live");
console.log(LIVE ? "LIVE — will INSERT into blog_posts (по одной строке)" : "DRY RUN — no writes (pass --live)");

// slug статьи -> slug города Relocost (и city_id самой статьи, и editorial-
// маркер ```calc``` в теле — один и тот же город, см. комментарий выше).
const POSTS = {
  "gde-zhivut-pugacheva-i-galkin-2026": { citySlug: "limassol" },
  "gde-zhivet-monetochka-2026": { citySlug: "vilnius" },
  "gde-zhivet-noize-mc-2026": { citySlug: "vilnius" },
  "gde-zhivet-zemfira-2026": { citySlug: "paris" },
  "gde-zhivet-slepakov-2026": { citySlug: "tel-aviv" },
  "gde-zhivet-meladze-2026": { citySlug: "marbella" },
  "gde-zhivet-poperechnyy-2026": { citySlug: "los-angeles" },
  "gde-zhivet-makarevich-2026": { citySlug: "netanya" },
  "gde-zhivet-shenderovich-2026": { citySlug: "prague" },
  "gde-zhivet-troitskiy-2026": { citySlug: "tallinn" },
};

const TAG = "Стоимость жизни";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function fetchWithRetry(url, opts, retries = 4, backoffMs = 1500) {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, opts);
      if (res.ok) return res;
      const body = await res.text();
      console.error(`  attempt ${attempt}/${retries}: ${res.status} ${body.slice(0, 300)}`);
    } catch (e) {
      console.error(`  attempt ${attempt}/${retries}: ${e.message}`);
    }
    if (attempt < retries) await sleep(backoffMs * attempt);
    else throw new Error(`Giving up after ${retries} attempts`);
  }
}

// Формат локального .md: "KEY: value" строки, потом "---CONTENT---", потом тело.
function parseLocalMd(content) {
  const sepIdx = content.indexOf("---CONTENT---");
  if (sepIdx === -1) throw new Error("No ---CONTENT--- separator found");
  const head = content.slice(0, sepIdx);
  const body = content.slice(sepIdx + "---CONTENT---".length).trim();
  const fm = {};
  for (const line of head.split("\n")) {
    const colon = line.indexOf(":");
    if (colon === -1) continue;
    fm[line.slice(0, colon).trim()] = line.slice(colon + 1).trim();
  }
  return { fm, body };
}

// Чистый заголовок для H1/title (см. тот же комментарий в скрипте болевого
// кластера — title в БД должен быть чистым заголовком без "| Relocost").
function extractH1(body) {
  const m = body.match(/^#\s+(.+)$/m);
  if (!m) throw new Error("No H1 found in body");
  return m[1].trim();
}

async function loadCities(slugs) {
  const wanted = [...new Set(slugs.filter(Boolean))];
  if (!wanted.length) return new Map();
  const res = await fetchWithRetry(
    `${SB_URL}/rest/v1/cities?select=id,slug&slug=in.(${wanted.join(",")})`,
    { headers },
  );
  const rows = await res.json();
  return new Map(rows.map((r) => [r.slug, r]));
}

const slugs = Object.keys(POSTS);
const citySlugs = Object.values(POSTS).map((p) => p.citySlug);
const cityBySlug = await loadCities(citySlugs);

// Проверка, что все нужные города реально существуют — если нет, останавли-
// ваемся до записи, а не публикуем статью со сломанным city_id/калькулятором.
for (const [slug, meta] of Object.entries(POSTS)) {
  if (!cityBySlug.has(meta.citySlug)) {
    console.error(`✗ ${slug}: city "${meta.citySlug}" не найден в cities — проверь slug`);
    process.exit(1);
  }
}

// Проверка на дубль slug статьи в blog_posts (узкий select, НЕ select *).
const existingRes = await fetchWithRetry(
  `${SB_URL}/rest/v1/blog_posts?select=slug&slug=in.(${slugs.join(",")})`,
  { headers },
);
const existingSlugs = new Set((await existingRes.json()).map((r) => r.slug));

const base = Date.now();
let added = 0,
  skipped = 0,
  errors = 0;

for (let i = 0; i < slugs.length; i++) {
  const slug = slugs[i];
  const meta = POSTS[slug];
  const filePath = path.join(BLOG_DIR, `${slug}.md`);
  if (!fs.existsSync(filePath)) {
    console.error(`✗ файл не найден: ${slug}.md`);
    errors++;
    continue;
  }

  if (existingSlugs.has(slug)) {
    console.log(`skip (уже есть): ${slug}`);
    skipped++;
    continue;
  }

  const { fm, body } = parseLocalMd(fs.readFileSync(filePath, "utf8"));
  const displayTitle = extractH1(body);
  const city = cityBySlug.get(meta.citySlug);

  const row = {
    title: displayTitle,
    slug,
    tag: TAG,
    read_time: parseInt(fm.READ_TIME ?? "12", 10),
    content_md: body,
    seo_title: fm.SEO_TITLE,
    seo_description: fm.SEO_DESCRIPTION ?? null,
    country_slug: null,
    city_id: city.id,
    cover_url: null,
    cover_unsplash_id: null,
    cover_author_name: null,
    cover_author_url: null,
    published: true,
    created_at: new Date(base - i * 3600 * 1000).toISOString(),
  };

  const wordCount = body.split(/\s+/).filter(Boolean).length;

  if (!LIVE) {
    const hasMarker = body.includes("```calc\ncity: " + meta.citySlug);
    console.log(
      `[dry] + ${slug}\n` +
        `  title: «${displayTitle}»\n` +
        `  city_id=${city.id} (${meta.citySlug}) | calc widget marker-ok=${hasMarker}\n` +
        `  tag="${row.tag}" | ${wordCount} слов, ${row.content_md.length} симв., read_time=${row.read_time}\n` +
        `  intro: ${body.split("\n\n").slice(1, 3).join(" / ").slice(0, 280)}...\n`,
    );
    added++;
    continue;
  }

  await fetchWithRetry(`${SB_URL}/rest/v1/blog_posts`, {
    method: "POST",
    headers,
    body: JSON.stringify(row),
  });
  console.log(`+ ${slug} (city=${meta.citySlug}, ${wordCount} слов)`);
  added++;
  await sleep(500);
}

console.log(`\ndone. added=${added} skipped=${skipped} errors=${errors} / total=${slugs.length}`);
