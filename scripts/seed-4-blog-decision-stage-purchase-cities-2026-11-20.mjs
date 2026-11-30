// Блог: 4 статьи decision-stage формата для городов с подтвержденными реальными
// покупками пакетов (таблица purchases, status=paid, проверено Викторией в
// Supabase напрямую 2026-11-20, не переcчитывалось этим скриптом).
// Профиль покупателей: Батуми x2, Дубай x2, Пхукет x2, плюс Кутаиси/Белград/
// Стамбул/Калининград/СПб/Москва/Фукуок/Медан/Сингапур/Барселона x1 каждый.
// Сигнал от Виктории 2026-11-20: сегодняшний "туристический" кластер (Абу-Даби,
// Доха, Чиангмай и т.д., см. seed-10-blog-stoimost-zhizni-cluster-2026-11-20.mjs)
// целит в верх воронки/охват, но ни один из 15 реальных платных заказов не
// пришелся на эти города. Этот батч — встречная ставка на decision-stage
// контент (практика: аренда надолго по районам, банковский счет, школы) именно
// для городов, где покупки УЖЕ случались, с приоритетом трем городам с 2+
// покупками (Батуми, Дубай, Пхукет).
//
// Это НЕ кластер "IT/цифровой кочевник" (см. запрет в CLAUDE.md от 2026-11-11) —
// ни одна из 4 статей не про визу для удаленщика/фрилансера, не про налоги
// цифрового кочевника и не про рейтинг "лучших городов для nomad". Темы:
// долгосрочная аренда по районам (Батуми, Дубай), банковский счет резидента/
// нерезидента (Дубай), школы и сады для детей-экспатов (Пхукет).
//
// Источники (WebSearch, ноябрь 2026, с оговорками по волатильности в самом
// тексте статей):
//  - Батуми, Дубай аренда по районам — напрямую из таблицы prices (category=rent),
//    единственный источник истины для цен в рублях на сайте, снято 20.11.2026.
//  - ОАЭ банковский счет — vc.ru/migration/2035350 (обновлено сентябрь 2025,
//    дата явно указана в статье и повторена в тексте с оговоркой).
//  - BISP (Пхукет) — официальная страница bisphuket.ac.th/admissions/school-fees/,
//    прайс-лист 2026-2027, снято 20.11.2026.
//  - HeadStart (Пхукет), русскоязычные сады — агрегаторы без единого
//    официального источника, в тексте статьи явно помечено как ориентир с
//    оговоркой "уточняйте у школы/сада напрямую".
//  - Курс: 1 AED ≈ 22,6 ₽ (ЦБ РФ 13.11.2026, по аналогии с уже опубликованной
//    stoimost-zhizni-v-ras-el-khayme-2026.md), 1 THB ≈ 2,6 ₽ (lib/city-routes.ts).
//
// Пишет в blog_posts через service-role REST (паттерн как в
// seed-10-blog-stoimost-zhizni-cluster-2026-11-20.mjs), читает локальный .md
// в формате SEO_TITLE/SEO_DESCRIPTION/READ_TIME + ---CONTENT---.
//
// Запуск: node scripts/seed-4-blog-decision-stage-purchase-cities-2026-11-20.mjs           (dry-run)
//         node scripts/seed-4-blog-decision-stage-purchase-cities-2026-11-20.mjs --live    (реальная запись)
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
  "arenda-kvartiry-v-batumi-2026-rayony": { city: "batumi", country_slug: "georgia", tag: "Жильё" },
  "arenda-zhilya-v-dubae-2026-rayony-i-budzhet": { city: "dubai", country_slug: "uae", tag: "Жильё" },
  "kak-otkryt-bankovskiy-schet-v-oae-2026": { city: "dubai", country_slug: "uae", tag: "Деньги и банки" },
  "shkoly-i-sady-na-phukete-dlya-detey-ekspatov-2026": { city: "phuket", country_slug: "thailand", tag: "Семья и дети" },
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
    read_time: parseInt(fm.READ_TIME ?? "10", 10),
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
