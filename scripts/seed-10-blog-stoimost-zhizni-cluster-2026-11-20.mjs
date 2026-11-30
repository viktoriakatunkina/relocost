// Блог: 10 статей, продолжение контент-стратегического пивота блога (2026-11-11,
// см. CLAUDE.md "Контент-стратегия блога — приоритет темам"). Кластер
// «статистика/тренды» (теги "Стоимость жизни" + "Сравнения") остается
// единственным источником измеримых кликов по пакету в блоге. Кластер
// "IT/цифровой кочевник" (визы для IT, nomad-визы, налоги удаленщиков) НЕ
// производим — явный запрет из CLAUDE.md, этот батч его не затрагивает.
//
// Проверка на дубли ПЕРЕД написанием (2026-11-20): к моменту старта задачи
// Алматы и Минск (исходные топ-2 "сравнения" без своей "стоимость жизни"
// статьи) уже были закрыты более ранним батчем
// (seed-2-blog-almaty-minsk-stoimost-zhizni-2027-nov2026.mjs, 2026-11-11) —
// плюс еще 15 городов добрали два more поздних батча (11-11..11-18). Полный
// обход blog_posts (5290+ постов) показал: почти каждый город, упомянутый в
// "Сравнения"-статьях, уже имеет cost-of-living контент — но НЕ обязательно
// под тегом "Стоимость жизни" (часто это "kak-pereekhat-v-X"/"zhizn-v-X" под
// тегом "Гайды и подборки"/"Страны и города" — по прежнему прецеденту
// Алматы/Минска такие статьи НЕ считаются закрытием пробела, т.к. аудит
// CLAUDE.md считает кластер именно по тегу). Отобраны 10 городов, где
// ПОДТВЕРЖДЕНО через прямой запрос blog_posts.eq(tag,'Стоимость жизни') —
// ни один не покрыт этим тегом, при этом у каждого есть собственная
// "Сравнения"-статья, доказывающая спрос (аналог Алматы/Астана →
// almaty-vs-astana-2026):
//   - Абу-Даби (UAE)      ← dubai-ili-abu-dhabi-2026, doha-vs-abu-dabi-2026
//   - Доха (Катар)        ← doha-vs-abu-dabi-2026 (вторая сторона того же пробела)
//   - Чиангмай (Таиланд)  ← phuket-vs-chiang-mai-gde-zhit-2026, bangkok-vs-chiangmai-gde-luchshe-2026
//   - Самуи (Таиланд)     ← phuket-ili-samui-2026
//   - Ханой (Вьетнам)     ← pereezd-vo-vetnam-hanoy-vs-hochimin-2026
//   - Измир (Турция)      ← stambul-ankara-izmir-gde-zhit-2026
//   - Бодрум (Турция)     ← bodrum-fethiye-sravnenie
//   - Коломбо (Шри-Ланка) ← galle-ili-kolombo-2026
//   - Манила (Филиппины)  ← упоминание в "Сравнения"-посте направления
//   - Гуанчжоу (Китай)    ← упоминание в "Сравнения"-посте направления (Пекин/Шанхай кластер)
// Торревьеха изначально рассматривалась (torrevieha-ili-alikante-2026), но
// отброшена: у нее уже ЕСТЬ статья с тегом "Стоимость жизни"
// (skolko-nuzhno-deneg-na-pereezd-v-torrevieha-2026) — настоящий дубль,
// Доха взята как равноценная замена с тем же уровнем доказанного спроса.
//
// Данные о ценах — таблица prices (category/item_name_ru/price_min/price_max,
// уже в рублях), снято 20.11.2026. Household-множители для пары/семьи —
// формула калькулятора lib/household.ts (food: adults*1.0+children*0.6,
// transport: adults*1.0+children*0.3, utilities: 1+(adults-1)*0.15+children*0.05,
// rent: 1.4 при children>0) — расчет воспроизведен вручную и сверен построчно
// для каждого города перед записью в .md.
//
// Виза: lib/visa.ts — uae/thailand/turkey/sri-lanka/philippines/china/qatar
// все "visa_free" (разные сроки, см. текст статей), vietnam — e-visa онлайн
// (verifiedAt 2026-09-29 для всех, кроме China — там отдельно подтверждено
// WebSearch продление безвиза до 31.12.2027, источники: expert.ru, snob.ru,
// gov.cn, июль 2026).
// Авиаперелеты — проверено WebSearch (ноябрь 2026, агрегаторы Aviasales/Tutu/
// Skyscanner), все цифры снабжены оговоркой "данные агрегаторов, зависят от
// даты" прямо в тексте статей.
// Цены пакетов — lib/packages.ts на 20.11.2026: places 79₽, budget 99₽,
// bundle 129₽, country_overview 79₽, country_cities 99₽.
//
// Пишет в blog_posts через service-role REST (паттерн как в
// seed-2-blog-almaty-minsk-stoimost-zhizni-2027-nov2026.mjs), читает локальный
// .md в формате SEO_TITLE/SEO_DESCRIPTION/READ_TIME + ---CONTENT---.
//
// Запуск: node scripts/seed-10-blog-stoimost-zhizni-cluster-2026-11-20.mjs           (dry-run)
//         node scripts/seed-10-blog-stoimost-zhizni-cluster-2026-11-20.mjs --live    (реальная запись)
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
  "stoimost-zhizni-v-abu-dabi-2027": { city: "abu-dhabi", country_slug: "uae", tag: "Стоимость жизни" },
  "stoimost-zhizni-v-dohe-2027": { city: "doha", country_slug: "qatar", tag: "Стоимость жизни" },
  "stoimost-zhizni-v-chiangmae-2027": { city: "chiang-mai", country_slug: "thailand", tag: "Стоимость жизни" },
  "stoimost-zhizni-na-samui-2027": { city: "samui", country_slug: "thailand", tag: "Стоимость жизни" },
  "stoimost-zhizni-v-hanoe-2027": { city: "hanoi", country_slug: "vietnam", tag: "Стоимость жизни" },
  "stoimost-zhizni-v-izmire-2027": { city: "izmir", country_slug: "turkey", tag: "Стоимость жизни" },
  "stoimost-zhizni-v-bodrume-2027": { city: "bodrum", country_slug: "turkey", tag: "Стоимость жизни" },
  "stoimost-zhizni-v-kolombo-2027": { city: "colombo", country_slug: "sri-lanka", tag: "Стоимость жизни" },
  "stoimost-zhizni-v-manile-2027": { city: "manila", country_slug: "philippines", tag: "Стоимость жизни" },
  "stoimost-zhizni-v-guanchzhou-2027": { city: "guangzhou", country_slug: "china", tag: "Стоимость жизни" },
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
