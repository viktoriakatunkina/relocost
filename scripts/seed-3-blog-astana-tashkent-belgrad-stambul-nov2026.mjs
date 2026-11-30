// Блог: 3 статьи, продолжение контент-стратегического пивота блога (2026-11-11,
// см. CLAUDE.md "Контент-стратегия блога — приоритет темам"). Кластер
// «статистика/тренды» (теги "Стоимость жизни" + "Сравнения") — почти единственный
// источник измеримых кликов по пакету в блоге.
//
// Проверка на дубли ПЕРЕД написанием (точечные select по blog_posts.slug и
// blog_posts.title ilike '%<Город>%', НЕ select *):
//  - stoimost-zhizni-v-astane-2027 — свободен. Астана упоминается в 3 статьях-
//    сравнениях блога (almaty-vs-astana-2026, minsk-ili-astana-2027,
//    astana-vs-bishkek-2026 — доказанный спрос через сравнения, та же картина,
//    что была у Алматы/Минска до их собственных цена-страниц), но НИ ОДНОЙ
//    собственной статьи формата "Стоимость жизни в X" с полной разбивкой
//    бюджета по составу семьи не было.
//  - tashkent-ili-astana-2027 — свободен (проверены варианты astana-ili-
//    tashkent-2027, tashkent-vs-astana). Ташкент фигурирует в 3 сравнениях
//    (almaty-ili-tashkent-2026, tashkent-ili-almaty-2027, tashkent-ili-tbilisi-
//    2026), Астана — в 3 (см. выше), но пары "Ташкент vs Астана" в блоге нет —
//    естественное недостающее звено сетки сравнений Центральной Азии.
//  - belgrad-ili-stambul-2027 — свободен (проверены варианты stambul-ili-
//    belgrad-2027, istanbul-vs-belgrade). Оба города — топ-направления эмиграции
//    (Белград: 5+ сравнений с Тбилиси/Будапештом/Нови-Садом; Стамбул: сравнения
//    с Антальей/Дубаем/Анкарой/Измиром), у обоих уже есть собственные
//    "Стоимость жизни в X 2027"-страницы (stoimost-zhizni-v-belgrade-2027,
//    stoimost-zhizni-v-stambule-2027), но прямого сравнения друг с другом не было.
//
// Города выбраны ТОЛЬКО из подтвержденных существующих городов сайта (точечный
// select по cities.slug ДО написания текста — astana/tashkent/istanbul/belgrade
// все найдены с id, см. комментарии ниже), независимо от параллельной работы
// другого агента по добавлению 5 новых городов.
//
// Данные о ценах — таблица prices (category/item_name_ru/price_min/price_max,
// уже в рублях), снято 17.11.2026 точечным select по city_id (НЕ select *):
// Астана (778f4038-e480-470b-be49-9600770c0e2d), Ташкент (069f4f66-b97f-41e4-
// b30a-db3d5a91d7d6). Для Белграда/Стамбула бюджетные цифры НЕ пересчитывались
// заново — переиспользованы вербатим из уже опубликованных и проверенных статей
// stoimost-zhizni-v-belgrade-2027 / stoimost-zhizni-v-stambule-2027 (тот же
// снимок prices на 7 ноября 2026, см. их собственные файлы), чтобы не разъехаться
// с уже живыми цифрами на сайте.
//
// Household-множители для пары/семьи — та же формула lib/household.ts, что и во
// всех предыдущих раундах (food: adults*1.0+children*0.6, transport:
// adults*1.0+children*0.3, utilities: 1+(adults-1)*0.15+children*0.05, rent:
// 1.4 при children>0) — пересчет для Астаны/Ташкента проверен вручную построчно,
// Астана дополнительно сверена с уже опубликованной minsk-ili-astana-2027
// (бюджет Астаны там посчитан по тому же prices-снимку и совпадает до рубля).
//
// Курс ЦБ РФ на 17 ноября 2026 (прямой запрос cbr.ru/scripts/XML_daily.asp):
// KZT 100 ₸ = 18,5718 ₽ (1 ₸ ≈ 0,185718 ₽); UZS 10 000 сум = 68,6269 ₽
// (1 сум ≈ 0,00686269 ₽).
//
// Виза — lib/visa.ts: kazakhstan "visa_free" (ЕАЭС, 90 дней/полугодие + с
// 01.11.2026 поэтапно QazETA, обязательно с 01.07.2027 — см. VISA_SOURCES,
// verifiedAt 2026-09-29 + подтверждено WebSearch нояб. 2026: meduza.io,
// novayagazeta.eu, freedom-travel.kz — детали QazETA по стоимости/срокам у
// разных источников расходятся, в тексте статей явная оговорка); uzbekistan
// "visa_free" (без формального лимита дней, регистрация с 15-го дня —
// подтверждено WebSearch нояб. 2026: travelto.ru, gov.uz); turkey "visa_free"
// до 60 дней за визит/90 за 180 (подтверждено WebSearch нояб. 2026, без
// изменений с прошлых раундов); serbia "visa_free" до 30 дней (подтверждено
// WebSearch нояб. 2026 — обсуждение отмены безвиза есть, но решения нет).
//
// Рейсы из Москвы — WebSearch по агрегаторам (Aviasales) на середину ноября
// 2026: Астана ~3,5 ч, ~20 прямых/нед, от ~10 100 до ~16 900 ₽; Ташкент ~3 ч
// 40–51 мин, 60–89 рейсов/нед, ~10 700–21 200 ₽ в зависимости от направления и
// снимка данных; Стамбул ~4–4,5 ч, десятки рейсов/нед, ~5 000–10 800 ₽;
// Белград ~2,5 ч (цифра уже использовалась в предыдущих раундах контента сайта
// про Белград, не пересчитывалась заново). Везде в тексте — оговорка про
// зависимость цены от даты/загрузки рейса.
//
// Пишет в blog_posts через service-role REST (тот же паттерн, что в
// предыдущих раундах), читает локальный .md в формате
// SEO_TITLE/SEO_DESCRIPTION/READ_TIME + ---CONTENT---.
//
// Запуск: node scripts/seed-3-blog-astana-tashkent-belgrad-stambul-nov2026.mjs           (dry-run)
//         node scripts/seed-3-blog-astana-tashkent-belgrad-stambul-nov2026.mjs --live    (реальная запись)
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

// city: чей city_id привязываем к посту (для comparisons — второй город в
// заголовке/slug, та же конвенция, что у almaty-vs-astana-2026 (city_id=Astana)
// и tashkent-ili-almaty-2027 (city_id=Tashkent)).
const POSTS = {
  "stoimost-zhizni-v-astane-2027": { city: "astana", country_slug: "kazakhstan", tag: "Стоимость жизни" },
  "tashkent-ili-astana-2027": { city: "astana", country_slug: null, tag: "Сравнения" },
  "belgrad-ili-stambul-2027": { city: "istanbul", country_slug: null, tag: "Сравнения" },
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

  const hasCalc = body.includes("```calc");
  const hasCta = body.includes("Посчитайте за 2 минуты");

  if (!LIVE) {
    console.log(
      `[dry] + ${slug} | city=${meta.city} country=${row.country_slug} tag="${row.tag}" | cover=${row.cover_url ? "ok" : "MISSING"} | calc=${hasCalc ? "ok" : "MISSING"} cta=${hasCta ? "ok" : "MISSING"} | ${row.content_md.length} симв. | «${row.title}»`,
    );
    added++;
    continue;
  }

  await fetchWithRetry(`${SB_URL}/rest/v1/blog_posts`, {
    method: "POST",
    headers,
    body: JSON.stringify(row),
  });
  console.log(`+ ${slug} (city=${meta.city}, country=${row.country_slug}, calc=${hasCalc}, cta=${hasCta})`);
  added++;
  await sleep(400);
}

console.log(`\ndone. added=${added} skipped=${skipped} errors=${errors} / total=${slugs.length}`);
