// Блог: 3 статьи, продолжение контент-стратегического пивота блога (2026-11-11,
// см. CLAUDE.md "Контент-стратегия блога — приоритет темам"). Та же пара правил,
// что для scripts/seed-2-blog-almaty-minsk-stoimost-zhizni-2027-nov2026.mjs:
// кластер «статистика/тренды» (теги "Стоимость жизни" + "Сравнения") — почти
// единственный источник измеримых кликов по пакету в блоге, приоритет — города,
// у которых уже есть доказанный спрос через статьи-сравнения, но НЕТ собственной
// "стоимость жизни в X"-статьи с тегом "Стоимость жизни".
//
// Проверка на дубли ПЕРЕД написанием: точечный запрос к blog_posts по slug
// (stoimost-zhizni-v-stambule-2027 / stoimost-zhizni-v-baku-2027 /
// stoimost-zhizni-v-belgrade-2027) — все три свободны. Запрос по title ILIKE
// "Стамбул"/"Баку"/"Белград" нашел 80+ существующих постов на эти города (в т.ч.
// istanbul-stoimost-zhizni-2026 тег "Переезд" — не "Стоимость жизни", и
// baku-byudzhet-odin-para-semya-2026 тег "Деньги и банки" — та же картина, что
// была с Алматы/Минском), но НИ ОДНОГО с заголовком формата "Стоимость жизни в X
// 2027" и тегом "Стоимость жизни". Стамбул/Баку/Белград — города, под которые
// существующие статьи-сравнения в блоге уже есть (5+ сравнений со Стамбулом,
// baku-vs-tbilisi-2026, belgrad-vs-tbilisi-2026 и другие) — ровно тот сигнал
// спроса, под который нужна собственная цена-страница.
//
// Данные о ценах — таблица prices (category/item_name_ru/price_min/price_max,
// уже в рублях), city_id Стамбул (a7bfc1a7-e787-42e4-8883-98ef70c21ead), Баку
// (57b9f39c-cc7f-416a-9f20-c54e6a91f3ef), Белград (5aff4968-be24-4e68-a25a-
// 86713efb0eae), снято 11.11.2026. Household-множители для пары/семьи — та же
// формула калькулятора из lib/household.ts, что и в Алматы/Минске (food:
// adults*1.0+children*0.6, transport: adults*1.0+children*0.3, utilities:
// 1+(adults-1)*0.15+children*0.05, rent: 1.4 при children>0) — пересчет
// проверен вручную построчно для каждого города, суммы в "Разбивке по
// категориям" сходятся с суммой в "Быстром ответе".
//
// Курсы валют (ЦБ РФ на 7 ноября 2026, проверено прямым запросом к cbr.ru):
// TRY 10 ₺ = 16,4264 ₽ (1 ₺ ≈ 1,643 ₽); AZN 1 манат = 48,3168 ₽; RSD 100
// динаров = 78,2214 ₽ (1 RSD ≈ 0,782 ₽).
// Numbeo Istanbul (last update 10.11.2026), Numbeo Baku (last update
// 11.11.2026), Numbeo Belgrade (last update 10.11.2026) — использованы для
// сверки диапазонов аренды/продуктов (через WebFetch конкретных позиций:
// 1BR в центре/на окраине, ЖКХ, интернет, мобильный тариф, обед, молоко,
// такси, проездной) и для средней чистой зарплаты (самооценка пользователей,
// НЕ официальная статистика — выборка Numbeo смещена к более высокооплачиваемым
// профессиям): Стамбул ₺58 186,59 (≈95 600 ₽), Баку 1 126,81 AZN (≈54 400 ₽),
// Белград 135 568,71 RSD (≈106 000 ₽).
// Виза: Турция — безвиз до 60 дней (lib/visa.ts, verifiedAt 2026-09-29);
// Азербайджан — безвиз, но с 1 января 2025 сокращен с 180 до 90 дней в год
// (проверено WebSearch, visasam.ru/kdmid.ru, не lib/visa.ts — там общий статус
// "visa_free" без деталей по дням); Сербия — безвиз до 30 дней (lib/visa.ts,
// verifiedAt 2026-09-29).
// Рейсы из Москвы — WebSearch по агрегаторам (Aviasales/Skyscanner/Azal) на
// начало-середину ноября 2026, с явной оговоркой в тексте статей, что цена
// зависит от даты/загрузки рейса.
//
// Пишет в blog_posts через service-role REST (тот же паттерн, что в
// scripts/seed-2-blog-almaty-minsk-stoimost-zhizni-2027-nov2026.mjs), читает
// локальный .md в формате SEO_TITLE/SEO_DESCRIPTION/READ_TIME + ---CONTENT---.
//
// Запуск: node scripts/seed-3-blog-stambul-baku-belgrad-stoimost-zhizni-2027-nov2026.mjs           (dry-run)
//         node scripts/seed-3-blog-stambul-baku-belgrad-stoimost-zhizni-2027-nov2026.mjs --live    (реальная запись)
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
  "stoimost-zhizni-v-stambule-2027": { city: "istanbul", country_slug: "turkey", tag: "Стоимость жизни" },
  "stoimost-zhizni-v-baku-2027": { city: "baku", country_slug: "azerbaijan", tag: "Стоимость жизни" },
  "stoimost-zhizni-v-belgrade-2027": { city: "belgrade", country_slug: "serbia", tag: "Стоимость жизни" },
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
