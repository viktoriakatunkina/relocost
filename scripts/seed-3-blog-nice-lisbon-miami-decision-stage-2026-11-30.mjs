// Блог: 3 decision-stage статьи для Ницца/Лиссабон/Майами — сигнал спроса от
// 28.11.2026, когда один покупатель за 11 минут купил пакеты budget+bundle по
// Ницце и Лиссабону плюс bundle по Майами (684 ₽) — явно сравнивал эти три
// города для релокации. Это первый реальный сигнал спроса конкретно по этим
// трем направлениям — закрепляем его decision-stage контентом, НЕ top-of-funnel
// "стоимость жизни в X" (эти статьи уже есть для всех трех городов).
//
// Это НЕ кластер "IT/цифровой кочевник" (запрет в CLAUDE.md от 2026-11-11) —
// ни одна из 3 статей не про визу для удаленщика/фрилансера, налоги цифрового
// кочевника и не про рейтинг "лучших городов для nomad".
//
// Темы отобраны после проверки покрытия в content/blog/ (~1000+ файлов) —
// изначально предложенные темы (виза/ВНЖ Франции для Ниццы) оказались уже
// плотно покрыты существующими статьями (parizh-viza-vnzh-dlya-rossiyan-2026,
// pereezd-vo-frantsiyu-iz-rossii-2026, и сама stoimost-zhizni-v-nice-2026 уже
// включает полный разбор визы D). Темы скорректированы на непокрытые углы:
//
//  1. bankovskiy-schet-v-nitse-dlya-rossiyan-2026 — банковский счет во
//     Франции для россиян в 2026: "серый список" ЕС с 29.01.2026, разъяснение
//     Еврокомиссии в марте 2026 про держателей ВНЖ/визы D, разрыв между
//     правилами и практикой французских банков, параллель с массовым
//     закрытием счетов крупнейшим банком Португалии (CGD, с 14.08.2026).
//     Непокрытый угол — существующие статьи про Францию дают банковской теме
//     1 абзац, без разбора санкционной динамики 2026 года.
//  2. arenda-zhilya-v-lissabone-2026-rayony — аренда жилья в Лиссабоне по
//     районам (Байша, Шиаду, Алфама, Белен, Параде/линия Кашкайш и другие) с
//     реальными ценами 2026 года + NIF/caução/fiador для подписания договора.
//     Тема из исходного ТЗ, непокрытый угол подтвержден — есть только
//     общегородские цифры (stoimost-zhizni-v-lissabone-2026), разбивки по
//     районам не было.
//  3. viza-i-bank-dlya-rossiyan-v-maiami-2026 — легальный статус (почему E-2
//     структурно недоступна России — нет треati договора; что реально с EB-5)
//     и банковский счет в США для россиян. Непокрытый угол — viza-v-ssha-
//     dlya-rossiyan.md разбирает только туристическую B-1/B-2 в целом по
//     стране, без привязки к Майами и без разбора инвесторских виз/банка.
//
// Источники (WebSearch, 30.11.2026, волатильные факты отражены в самом тексте
// статей с оговорками):
//  - ЕС "серый список" по AML с 29.01.2026, разъяснение Еврокомиссии 03.2026
//    про ВНЖ/визу D — zona.media, meduza.io, themoscowtimes.com (все
//    17.03.2026), gsl.org.
//  - Блокировки переводов во Франции даже у ВНЖ-держателей — companies.rbc.ru
//    (нач. 2026).
//  - CGD (Португалия) закрытие счетов с 14.08.2026 — novayagazeta.eu,
//    themoscowtimes.com, mezha.net (все 15-16.06.2026).
//  - Revolut закрывает счета россиян без ВНЖ/гражданства ЕС после 19-го
//    пакета санкций (10.2025) — упомянуто в том же корпусе источников.
//  - Лиссабон по районам — spotahome.com/blog/lisbon-rental-guide-2026
//    (таблица помечена как данные 2025, актуализирована в гайде 2026),
//    anchorless.io (Numbeo/Idealista city-wide), NIF/caução/fiador —
//    idealista.pt/en/news (21.06.2026), deco.proteste.pt, migaku.com.
//  - St. Julian's School (Каркавелуш) стоимость 2026/27 — doris.school,
//    getwherenext.com (12 384-29 097 €/год, подтверждено двумя агрегаторами).
//  - E-2 недоступна России (нет treaty of commerce and navigation) — alazlaw.com
//    (несколько статей 2026), terms.law.
//  - EB-5 условия 2026 ($800k/$1.05M, квота 10 000/год, рост госсборов с
//    30.11.2026) — internationalinvestment.biz, prian.ru, terms.law.
//  - Открытие банковского счета в США без SSN/ITIN — easypay.world
//    (обновлено 30.03.2026), monito.com, bankrate.com.
//  - Аренда жилья в США без SSN/кредитной истории (гарант-сервисы, депозит) —
//    novacredit.com, forrent.com — общие для США данные, не специфичные для
//    Майами, явно помечено в тексте статьи.
//
// Пишет в blog_posts через service-role REST (паттерн как в
// seed-5-blog-decision-stage-wave2-2026-11-24.mjs), читает локальный .md в
// формате SEO_TITLE/SEO_DESCRIPTION/READ_TIME + ---CONTENT---.
//
// Запуск: node scripts/seed-3-blog-nice-lisbon-miami-decision-stage-2026-11-30.mjs           (dry-run)
//         node scripts/seed-3-blog-nice-lisbon-miami-decision-stage-2026-11-30.mjs --live    (реальная запись)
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
  "bankovskiy-schet-v-nitse-dlya-rossiyan-2026": { city: "nice", country_slug: "france", tag: "Деньги и банки" },
  "arenda-zhilya-v-lissabone-2026-rayony": { city: "lisbon", country_slug: "portugal", tag: "Жилье" },
  "viza-i-bank-dlya-rossiyan-v-maiami-2026": { city: "miami", country_slug: "usa", tag: "Деньги и банки" },
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function fetchWithRetry(url, opts, retries = 4, backoffMs = 1500) {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, opts);
      if (res.ok) return res;
      const body = await res.text();
      console.error(`  attempt ${attempt}/${retries}: ${res.status} ${body.slice(0, 300)}`);
      if (res.status === 402) {
        throw new Error("HTTP 402 — Supabase billing/quota restriction, stopping immediately");
      }
    } catch (e) {
      console.error(`  attempt ${attempt}/${retries}: ${e.message}`);
      if (String(e.message).includes("402")) throw e;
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
