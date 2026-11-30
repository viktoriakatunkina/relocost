// Блог: 2 статьи, продолжение контент-стратегического пивота (2026-11-11, см.
// CLAUDE.md "Контентная стратегия блога — приоритет темам"). Производим
// ТОЛЬКО кластер «стоимость жизни/сравнения», НЕ кластер IT/цифровой
// кочевник (сознательное решение Виктории от 2026-11-11).
//
// Выбор тем: проверка через Яндекс.Метрику (счетчик 109622218, Stat API,
// 60 дней, 18.11.2026) трафика ВСЕХ ~89 статей-сравнений блога (slug
// содержит "vs-"/"ili-"). Топ-2 строго по правилу "оба города/страны пары
// НЕ имеют собственной stoimost-zhizni-v-X статьи" (после проверки — многие
// топовые пары на деле частично закрыты статьями под другими заголовками/
// тегами, напр. almaty-vs-astana-2026 — оба Алматы и Астана уже имеют
// stoimost-zhizni-в-X; kazakhstan-vs-uzbekistan — Казахстан закрыт через
// Алматы/Астану; slovakiya-vs-sloveniya-dlya-rossiyan-2026 — 271 визит,
// абсолютный лидер всего блога, но Любляна уже имеет
// lyublyana-stoimost-zhizni-2026.md, статья дисквалифицирована):
//   1. helsinki-vs-stokgolm-2026 — 20 визитов/60д. Стокгольм уже закрыт
//      (zhizn-v-stokgolme-2026.md), но Хельсинки — НЕТ ни одной статьи под
//      тегом "Стоимость жизни" (есть только статьи кластера IT/nomad:
//      finlyandiya-it-helsinki-pereezd-2026 и еще 10+ подобных — не
//      считаются по методике, см. прецедент
//      seed-2-blog-almaty-minsk-stoimost-zhizni-2027-nov2026.mjs).
//   2. dubai-ili-ras-el-khayma-gde-deshevle-zhit-2026 — 7 визитов/60д.
//      Дубай уже закрыт (stoimost-zhizni-v-dubae-2026.md), Рас-эль-Хайма —
//      НЕТ статьи с тегом "Стоимость жизни" (есть
//      skolko-nuzhno-deneg-na-pereezd-v-ras-el-khaymu-2026.md, тег "Деньги и
//      банки" — не попадает в кластер-фильтр CLAUDE.md, тот же паттерн, что
//      с zhizn-v-almaty-2026 в прошлом раунде).
// Обе выбранные темы — города каталога Relocost с данными в prices
// (калькулятор рендерится корректно).
//
// Данные о ценах — таблица prices (category/item_name_ru/price_min/
// price_max, уже в рублях), city_id Хельсинки (aa5a78fd-7c00-40a6-ac94-
// b25c92ce448d) и Рас-эль-Хайма (ec02b62e-e2ca-4fb1-82ef-8cea610168e7),
// снято 18.11.2026. Household-множители для пары/семьи — формула
// калькулятора lib/household.ts (food: adults*1.0+children*0.6, transport:
// adults*1.0+children*0.3, utilities: 1+(adults-1)*0.15+children*0.05,
// rent: 1.4 при children>0).
//
// Курсы валют (ЦБ РФ, проверено WebSearch 18.11.2026): 1 € ≈ 91,03 ₽ (15
// ноября 2026); 1 AED ≈ 22,60 ₽ (13 ноября 2026).
// Виза: Финляндия — не в списке visa_free в lib/visa.ts, резко ограничила
// неэкстренный въезд для РФ с 2022, verifiedAt 2026-09-29
// (finlandabroad.fi). ОАЭ — visa_free до 90 дней, verifiedAt 2026-09-29
// (mofa.gov.ae).
// Цены пакетов — lib/packages.ts на 18.11.2026: places 79₽, budget 99₽,
// bundle 129₽, country_overview 79₽, country_cities 99₽.
//
// Пишет в blog_posts через service-role REST (паттерн как в
// scripts/seed-2-blog-almaty-minsk-stoimost-zhizni-2027-nov2026.mjs), читает
// локальный .md в формате SEO_TITLE/SEO_DESCRIPTION/READ_TIME +
// ---CONTENT---.
//
// Запуск: node scripts/seed-2-blog-helsinki-rak-stoimost-zhizni-2026-nov2026.mjs           (dry-run)
//         node scripts/seed-2-blog-helsinki-rak-stoimost-zhizni-2026-nov2026.mjs --live    (реальная запись)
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
  "stoimost-zhizni-v-helsinki-2026": { city: "helsinki", country_slug: "finland", tag: "Стоимость жизни" },
  "stoimost-zhizni-v-ras-el-khayme-2026": { city: "ras-al-khaimah", country_slug: "uae", tag: "Стоимость жизни" },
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
