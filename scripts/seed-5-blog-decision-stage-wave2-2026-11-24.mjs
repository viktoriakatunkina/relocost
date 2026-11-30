// Блог: 5 статей decision-stage формата для городов с подтвержденными реальными
// покупками пакетов (Батуми, Дубай, Пхукет, Кутаиси, Стамбул — см. предыдущий
// батч scripts/seed-4-blog-decision-stage-purchase-cities-2026-11-20.mjs и
// решение Виктории от 2026-11-20).
//
// Это вторая волна той же стратегии: практические decision-stage темы под
// города с доказанным спросом, НЕ кластер "IT/цифровой кочевник" (запрет в
// CLAUDE.md от 2026-11-11) — ни одна из 5 статей не про визу для удаленщика,
// налоги цифрового кочевника или рейтинг "лучших городов для nomad".
//
// Темы (из бэклога прошлой сессии, отбор 5 из 6 по минимальному пересечению
// с уже опубликованными 4 статьями волны 1 — аренда Батуми/Дубай по районам,
// банковский счет ОАЭ, школы Пхукет):
//  1. vnj-cherez-ip-v-batumi-2026 — новые правила трудовой миграции Грузии
//     с 1 марта 2026 (ИП обязаны получать разрешение на работу + ВНЖ,
//     переходный дедлайн 1 января 2027 для уже зарегистрированных).
//  2. arenda-kvartiry-v-kutaisi-2026-rayony — аренда по районам (Никеа,
//     Вакисубани, Автокарханa, Застава, направление Цхалтубо).
//  3. ikamet-v-stambule-2026-poshagovaya-instrukciya — ВНЖ Турции (икамет)
//     через Стамбул, пошагово, включая закрытые районы (махалле >20%).
//  4. perevozka-zhivotnyh-na-phuket-2026 — ввоз собаки/кота в Таиланд:
//     DLD import permit, вакцины, карантин.
//  5. voditelskie-prava-v-dubae-2026 — обмен/получение прав в Дубае для
//     россиян (Россия НЕ в списке обмена RTA) — узкая тема, не дублирует
//     уже опубликованную kak-kupit-mashinu-v-dubae-2026.md (покупка/
//     регистрация авто).
//
// Источники (WebSearch, 24.11.2026, с оговорками по волатильности в самом
// тексте статей — часть цифр явно помечена как спорная/расходящаяся между
// источниками):
//  - Грузия ИП/ВНЖ: pbservices.ge/blog/residence-permit-georgia-as-individual-entrepreneur,
//    georgiatoday.ge (апрель 2026, обновление порогов), KPMG fa26-117.pdf
//    (дедлайн 1 января 2027 для ИП, зарегистрированных до 1 марта 2026).
//  - Кутаиси районы: Wikiwand (список 13 административных единиц), aggregator-
//    блоги (wander-lush, jarniascyril) — цены по районам отсутствуют в
//    надежных источниках, использованы city-wide цифры из уже опубликованной
//    content/blog/zhizn-v-kutaisi-2026.md (сами эти цифры из базы Relocost).
//  - Стамбул икамет: tutu.ru, immigrantinvest.com, e-ikamet (964 TRY card fee
//    2026), turk.estate (порог закрытия районов 20%/25%).
//  - Таиланд питомцы: zoovettravel.com/atlas/tailandia-en.html (DLD permit
//    process, 500 THB fee), opsmoac.go.th (официальный, но файл не отдавался
//    при проверке).
//  - Дубай права: visasam.ru, meydanfz.ae (Russia not on RTA exchange list,
//    costs 3000-6000 AED).
//  - Курсы (ЦБ РФ, середина ноября 2026, округлено): 1 GEL ≈ 32 ₽,
//    1 TRY ≈ 1,65 ₽, 1 THB ≈ 2,5 ₽, 1 AED ≈ 22,5 ₽.
//
// ВАЖНО: на момент написания этого скрипта (24.11.2026) Supabase-проект
// relocost полностью заблокирован на уровне API — любой REST-запрос
// (GET/POST, любая таблица) возвращает:
//   {"message":"Service for this project is restricted due to the following
//   violations: exceed_storage_size_quota. The project owner must upgrade
//   their plan or remove spend caps to restore service."}
// Это НЕ решается кодом/скриптом — нужно действие Виктории в Supabase
// Dashboard (https://supabase.com/dashboard/project/<ref>/settings/billing) —
// либо увеличить план, либо снять spend cap, либо освободить место в Storage.
// --live выполнение этого скрипта до восстановления доступа будет падать на
// запросах к cities/blog_posts. Проверено --dry-run (не требует сети, кроме
// отсутствующего шанса на loadCities, который в dry-run тоже упадет, если
// сервис все еще заблокирован — в таком случае сначала чини доступ, потом
// запускай батч).
//
// Пишет в blog_posts через service-role REST (паттерн как в
// seed-4-blog-decision-stage-purchase-cities-2026-11-20.mjs), читает локальный
// .md в формате SEO_TITLE/SEO_DESCRIPTION/READ_TIME + ---CONTENT---.
//
// Запуск: node scripts/seed-5-blog-decision-stage-wave2-2026-11-24.mjs           (dry-run)
//         node scripts/seed-5-blog-decision-stage-wave2-2026-11-24.mjs --live    (реальная запись)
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
  "vnj-cherez-ip-v-batumi-2026": { city: "batumi", country_slug: "georgia", tag: "ВНЖ" },
  "arenda-kvartiry-v-kutaisi-2026-rayony": { city: "kutaisi", country_slug: "georgia", tag: "Жилье" },
  "ikamet-v-stambule-2026-poshagovaya-instrukciya": { city: "istanbul", country_slug: "turkey", tag: "ВНЖ" },
  "perevozka-zhivotnyh-na-phuket-2026": { city: "phuket", country_slug: "thailand", tag: "Гайд" },
  "voditelskie-prava-v-dubae-2026": { city: "dubai", country_slug: "uae", tag: "Практика" },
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

let cityBySlug = new Map();
try {
  cityBySlug = await loadCities(citySlugs);
} catch (e) {
  console.error(`\n✗ Не удалось получить города из Supabase: ${e.message}`);
  console.error("  Если это ошибка exceed_storage_size_quota — см. комментарий в начале файла,");
  console.error("  сначала нужно восстановить доступ к проекту в Supabase Dashboard.\n");
  if (LIVE) process.exit(1);
  console.log("  Продолжаю в dry-run без данных городов (cover_url будет пустым).\n");
}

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

  if (LIVE) {
    const existsRes = await fetchWithRetry(`${SB_URL}/rest/v1/blog_posts?slug=eq.${slug}&select=id`, {
      headers,
    });
    const existing = await existsRes.json();
    if (existing.length) {
      console.log(`skip (уже есть): ${slug}`);
      skipped++;
      continue;
    }
  }

  const { fm, body } = parseLocalMd(fs.readFileSync(filePath, "utf8"));
  const city = meta.city ? cityBySlug.get(meta.city) : null;
  if (meta.city && !city && LIVE) {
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
      `[dry] + ${slug} | city=${meta.city} country=${row.country_slug} tag="${row.tag}" | cover=${row.cover_url ? "ok" : "MISSING (ожидаемо без сети)"} | ${row.content_md.length} симв. | «${row.title}»`,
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
