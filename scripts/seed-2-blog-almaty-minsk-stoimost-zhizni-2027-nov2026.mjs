// Блог: 2 статьи, контент-стратегический пивот блога (2026-11-11, см. CLAUDE.md
// "Контент-стратегия блога — приоритет темам"). Аудит 60-дневного трафика
// подтвердил, что кластер «статистика/тренды» (теги "Стоимость жизни" +
// "Сравнения") — единственный источник измеримых кликов по пакету в блоге.
// Топ-2 статьи этого кластера по трафику — almaty-vs-astana-2026 (~140
// визитов/60д) и minsk-ili-moskva-2026 (~59 визитов/60д) — но ни у Алматы, ни
// у Минска нет отдельной собственной "стоимость жизни в X"-статьи в точном
// формате головного запроса (есть похожие по смыслу статьи с другими тегами/
// заголовками: zhizn-v-almaty-2026 тег "Гайды и подборки",
// minsk-byudzhet-odin-para-semya-2026 тег "Деньги и банки" — не попадают в
// кластер-фильтр CLAUDE.md, который считается по тегам "Стоимость жизни"/
// "Сравнения"). Эта пара статей закрывает пробел именно в этом формате.
//
// Проверка на дубли ПЕРЕД написанием: прямой запрос к blog_posts по
// city_id/slug/title нашёл ~15-30 существующих постов на город у каждого
// (Алматы/Минск), но НИ ОДНОГО с заголовком формата "Стоимость жизни в X
// ГГГГ" и тегом "Стоимость жизни" — используемым во всех остальных статьях
// этого формата (stoimost-zhizni-v-sofii-2026, stoimost-zhizni-v-bakuriani-2026
// и т.д.). Слаги stoimost-zhizni-v-almaty-2027 / stoimost-zhizni-v-minske-2027
// свободны (проверено запросом к blog_posts).
//
// Данные о ценах — таблица prices (category/item_name_ru/price_min/price_max,
// уже в рублях), city_id алматы (b74a9b7b-dcea-4ff7-9e8e-11849dc7ec47) и минск
// (477ad186-d835-48e5-b03a-97b1fb6a50f8), снято 11.11.2026. Household-множители
// для пары/семьи — реальная формула калькулятора из lib/household.ts
// (food: adults*1.0+children*0.6, transport: adults*1.0+children*0.3,
// utilities: 1+(adults-1)*0.15+children*0.05, rent: 1.4 при children>0) —
// расчёт для Минска сошёлся ТОЧНО с уже опубликованной статьёй
// minsk-ili-moskva-2026 (47 300–76 600 / 65 265–105 635 / 85 480–138 190 ₽),
// что подтверждает корректность формулы и перенесено на Алматы без изменений
// методики.
//
// Курсы валют (ЦБ РФ, 7 ноября 2026, проверено WebSearch): 100 KZT ≈ 18,18 ₽
// (1 ₸ ≈ 0,182 ₽, 1 ₽ ≈ 5,5 ₸); 1 BYN ≈ 27,4518 ₽.
// Numbeo Almaty (last update 10.11.2026) и Numbeo Minsk (last update
// 08.11.2026) использованы для сверки диапазонов аренды/продуктов и для
// средней чистой зарплаты (с явной оговоркой "самооценка пользователей, не
// официальная статистика" — Numbeo-выборка смещена в сторону более
// высокооплачиваемых профессий).
// Виза: безвиз для обеих стран (lib/visa.ts kazakhstan/belarus: "visa_free",
// verifiedAt 2026-09-29).
// Цены пакетов — lib/packages.ts на 11.11.2026: places 79₽, budget 99₽,
// bundle 129₽, country_overview 79₽, country_cities 99₽.
//
// Пишет в blog_posts через service-role REST (паттерн как в
// scripts/seed-1-blog-panama-city-oct19-2026.mjs), читает локальный .md в
// формате SEO_TITLE/SEO_DESCRIPTION/READ_TIME + ---CONTENT--- (формат, в
// котором уже лежит бэкап stoimost-zhizni-v-sofii-2026.md).
//
// Запуск: node scripts/seed-2-blog-almaty-minsk-stoimost-zhizni-2027-nov2026.mjs           (dry-run)
//         node scripts/seed-2-blog-almaty-minsk-stoimost-zhizni-2027-nov2026.mjs --live    (реальная запись)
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
console.log(LIVE ? "LIVE — will INSERT into blog_posts" : "DRY RUN — no writes (pass --live)");

const POSTS = {
  "stoimost-zhizni-v-almaty-2027": { city: "almaty", country_slug: "kazakhstan", tag: "Стоимость жизни" },
  "stoimost-zhizni-v-minske-2027": { city: "minsk", country_slug: "belarus", tag: "Стоимость жизни" },
};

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

async function loadCities(slugs) {
  const wanted = [...new Set(slugs.filter(Boolean))];
  if (!wanted.length) return new Map();
  const res = await fetchWithRetry(
    `${SB_URL}/rest/v1/cities?select=id,slug,unsplash_url,unsplash_author_name,unsplash_author_url&slug=in.(${wanted.join(",")})`,
    { headers },
  );
  const rows = await res.json();
  return new Map(rows.map((r) => [r.slug, r]));
}

const slugs = Object.keys(POSTS);
const citySlugs = Object.values(POSTS).map((p) => p.city);
const cityBySlug = await loadCities(citySlugs);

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

  const existsRes = await fetchWithRetry(`${SB_URL}/rest/v1/blog_posts?slug=eq.${slug}&select=id`, {
    headers,
  });
  const existing = await existsRes.json();
  if (existing.length) {
    console.log(`skip (уже есть): ${slug}`);
    skipped++;
    continue;
  }

  const { fm, body } = parseLocalMd(fs.readFileSync(filePath, "utf8"));
  const city = meta.city ? cityBySlug.get(meta.city) : null;
  if (meta.city && !city) {
    console.error(`✗ ${slug}: город "${meta.city}" не найден в cities`);
    errors++;
    continue;
  }

  const row = {
    title: fm.SEO_TITLE,
    slug,
    tag: meta.tag,
    read_time: parseInt(fm.READ_TIME ?? "13", 10),
    content_md: body,
    seo_title: fm.SEO_TITLE,
    seo_description: fm.SEO_DESCRIPTION ?? null,
    country_slug: meta.country_slug,
    city_id: city?.id ?? null,
    cover_url: city?.unsplash_url || null,
    cover_unsplash_id: null,
    cover_author_name: city?.unsplash_author_name ?? null,
    cover_author_url: city?.unsplash_author_url ?? null,
    published: true,
    created_at: new Date(base - i * 3600 * 1000).toISOString(),
  };

  if (!LIVE) {
    console.log(
      `[dry] + ${slug} | city=${meta.city} country=${row.country_slug} tag="${row.tag}" | cover=${row.cover_url ? "ok" : "MISSING"} | ${row.content_md.length} симв. | «${row.title}»`,
    );
    added++;
    continue;
  }

  await fetchWithRetry(`${SB_URL}/rest/v1/blog_posts`, {
    method: "POST",
    headers,
    body: JSON.stringify(row),
  });
  console.log(`+ ${slug} (city=${meta.city}, country=${row.country_slug})`);
  added++;
  await sleep(400);
}

console.log(`\ndone. added=${added} skipped=${skipped} errors=${errors} / total=${slugs.length}`);
