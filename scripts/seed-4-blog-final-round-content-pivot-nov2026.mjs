// Блог: финальный раунд контент-стратегического пивота блога (2026-11-11, см.
// CLAUDE.md "Контент-стратегия блога — приоритет темам"). 4 статьи, последние
// из приоритетного списка 12 — остальные 8 ("Стоимость жизни в X 2027") уже
// опубликованы прошлыми раундами (seed-2/seed-3-blog-*-2027-nov2026.mjs). Эти
// 4 — ДРУГОЙ формат (сравнение/листикл/рейтинг), не "стоимость жизни в X":
//
//   tashkent-ili-almaty-2027       — сравнение (эталон структуры: almaty-vs-
//                                    astana-2026). Проверка дублей: похожая
//                                    статья almaty-ili-tashkent-2026 (тег
//                                    "Сравнения") уже существует за 2026 год —
//                                    это легитимный годовой паттерн обновления
//                                    (-2026 → -2027), не дубль: новая версия
//                                    пересчитывает бюджет по курсу 12.11.2026
//                                    и добавляет нюанс Kazakhstan ETA (новый
//                                    факт, появившийся 01.11.2026, которого не
//                                    было в версии 2026 года).
//   minsk-ili-astana-2027          — сравнение (эталон структуры: minsk-ili-
//                                    moskva-2026). Прямого дубля Минск/Астана
//                                    не найдено.
//   top-10-gorodov-byudzhet-100000-150000-2027 — листикл (эталон структуры:
//                                    kuda-pereekhat-s-byudzhetom-50000-80000-
//                                    reyting-gorodov-2026). Диапазон 100-150к
//                                    не покрыт ни одной /list/ подборкой
//                                    (lib/lists.ts) — топ-10 городов посчитан
//                                    вручную по той же формуле, что и
//                                    lib/city-budget.ts::monthlyBudgetFrom
//                                    (аренда на окраине + продукты + проездной
//                                    + ЖКХ), точечным запросом к prices по 254
//                                    городам, снято 12.11.2026.
//   reyting-stran-dlya-pereezda-iz-rossii-2027 — обновление главного формата
//                                    кластера (эталон: top-10-stran-dlya-
//                                    relokatsii-2026, тег "Сравнения", explicitly
//                                    упомянут в CLAUDE.md как топ-трафик
//                                    статья). Проверка дублей ПЕРЕД публикацией:
//                                    нашлось 4 близких статьи за 2026 год с
//                                    разными тегами (top-10-stran-dlya-
//                                    relokatsii-2026 "Сравнения",
//                                    reiting-stran-dlya-pereezda-iz-rossii-2026
//                                    "Гайды и подборки", top-10-stran-dlya-
//                                    pereezda-2026-reyting "Сравнения",
//                                    top-stran-dlya-pereezda-rossiyan-2026
//                                    "Гайды и подборки") — уже существующая
//                                    каннибализация внутри блога, НЕ созданная
//                                    этой задачей. Новая статья — годовое
//                                    обновление (-2026 → -2027) самой
//                                    трафикообразующей версии, с тегом
//                                    "Сравнения" (критично для кластера, см.
//                                    CLAUDE.md), а не тегом эталона по
//                                    заголовку — тег эталона по заголовку
//                                    ("Гайды и подборки") не входит в
//                                    выигрышный кластер.
//
// Данные о ценах — таблица prices (category/item_name_ru/price_min/price_max,
// в рублях), точечные запросы по city_id Ташкента, Алматы, Минска, Астаны,
// Еревана, Тбилиси, Белграда, Бангкока, Лимасола, Дубая, Лиссабона — снято
// 12.11.2026. Household-формула (пара/семья) — та же, что во всех предыдущих
// раундах (food: adults*1.0+children*0.6, transport: adults*1.0+children*0.3,
// utilities: 1+(adults-1)*0.15+children*0.05, rent: 1.4 при children>0) —
// пересчет для Ташкента/Алматы/Минска/Астаны проверен вручную и для Минска
// совпал с уже опубликованными цифрами в minsk-ili-moskva-2026 (65265-105635
// пара, 85480-138190 семья) — подтверждение корректности формулы.
//
// Топ-10 городов для листикла 100-150к — посчитан скриптом по той же формуле,
// что lib/city-budget.ts (БЕЗ учета "Домашний интернет"/"Мобильная связь" —
// они в категории communication, а не utilities, которую фильтрует
// getCitiesWithBudget(); это существующая особенность прод-кода, не баг,
// внесенный этой задачей — сохранено для совпадения с тем, что реально
// посчитает сайт в /list/, если такая подборка появится).
//
// Курс ЦБ РФ на 12.11.2026 (cbr.ru/scripts/XML_daily.asp): USD 82,6617 ₽, EUR
// 92,6968 ₽, KZT 100 тенге = 18,4711 ₽, UZS 10000 сум = 69,0342 ₽, BYN 1 =
// 27,4898 ₽.
//
// Визовые нюансы, проверенные WebSearch 12.11.2026 (не просто взяты из
// lib/visa.ts, который местами устарел на дату публикации):
//   - Казахстан: с 01.11.2026 поэтапно вводится платное ETA (QazETA),
//     обязательно с 01.07.2027, ~3900 тенге (~720 ₽) заранее / ~7800 тенге
//     (~1440 ₽) на границе, не увеличивает лимит пребывания 90 дней.
//   - Узбекистан: официального лимита 30/60 дней НЕТ (устаревшая информация
//     в интернете) — только обязательная регистрация с 15-го дня.
//   - Черногория: с 01.11.2026 ВВЕДЕНА ВИЗА для россиян (решение
//     правительства от 23.07.2026) — lib/visa.ts на дату публикации ЕЩЕ
//     показывает "visa_free" с комментарием "требует ручной правки после
//     01.11.2026" — это тот самый момент, контент блога использует
//     актуальный факт, lib/visa.ts НЕ редактировался в рамках этой задачи
//     (отдельная инженерная правка, не контент).
//   - Таиланд: с 15.09.2026 безвиз сокращен с 60 до 30 дней (уже
//     зафиксировано в прошлом раунде, повторно подтверждено).
//   - Portugal D8: минимальный доход 3680 €/мес на 2026 год (4х минимальная
//     зарплата Португалии 920 €), индексируется ежегодно.
//
// Пишет в blog_posts через service-role REST (тот же паттерн, что в
// предыдущих раундах), читает локальный .md в формате
// SEO_TITLE/SEO_DESCRIPTION/READ_TIME + ---CONTENT---.
//
// Запуск: node scripts/seed-4-blog-final-round-content-pivot-nov2026.mjs           (dry-run)
//         node scripts/seed-4-blog-final-round-content-pivot-nov2026.mjs --live    (реальная запись)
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

// city: null — статья не привязана к одному городу (листикл/рейтинг стран).
// country_slug: null — сравнение городов из разных стран (как в minsk-ili-
// moskva-2026), заполнен только когда уместно.
// coverCity — отдельное поле: город, чье фото берем для cover_url, когда
// статья НЕ привязана к одному городу (city_id остается null) — листикл и
// рейтинг стран физически не про один город, но обложка нужна (так же
// сделано у top-10-stran-dlya-relokatsii-2026 и у budget-листикла 50-80к:
// cover_url заполнен, city_id/country_slug — null).
const POSTS = {
  "tashkent-ili-almaty-2027": { city: "tashkent", country_slug: null, tag: "Сравнения" },
  "minsk-ili-astana-2027": { city: "minsk", country_slug: null, tag: "Сравнения" },
  "top-10-gorodov-byudzhet-100000-150000-2027": { city: null, coverCity: "prague", country_slug: null, tag: "Сравнения" },
  "reyting-stran-dlya-pereezda-iz-rossii-2027": { city: null, coverCity: "yerevan", country_slug: null, tag: "Сравнения" },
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
const citySlugs = Object.values(POSTS).flatMap((p) => [p.city, p.coverCity]);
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
  const coverCity = meta.coverCity ? cityBySlug.get(meta.coverCity) : city;
  if (meta.coverCity && !coverCity) {
    console.error(`✗ ${slug}: coverCity "${meta.coverCity}" не найден в cities`);
    errors++;
    continue;
  }

  const row = {
    title: fm.SEO_TITLE,
    slug,
    tag: meta.tag,
    read_time: parseInt(fm.READ_TIME ?? "12", 10),
    content_md: body,
    seo_title: fm.SEO_TITLE,
    seo_description: fm.SEO_DESCRIPTION ?? null,
    country_slug: meta.country_slug,
    city_id: city?.id ?? null,
    cover_url: coverCity?.unsplash_url || null,
    cover_unsplash_id: null,
    cover_author_name: coverCity?.unsplash_author_name ?? null,
    cover_author_url: coverCity?.unsplash_author_url ?? null,
    published: true,
    created_at: new Date(base - i * 3600 * 1000).toISOString(),
  };

  if (!LIVE) {
    console.log(
      `[dry] + ${slug} | city=${meta.city ?? "—"} country=${row.country_slug ?? "—"} tag="${row.tag}" | cover=${row.cover_url ? "ok" : "MISSING"} | ${row.content_md.length} симв. | «${row.title}»`,
    );
    added++;
    continue;
  }

  await fetchWithRetry(`${SB_URL}/rest/v1/blog_posts`, {
    method: "POST",
    headers,
    body: JSON.stringify(row),
  });
  console.log(`+ ${slug} (city=${meta.city ?? "—"}, country=${row.country_slug ?? "—"})`);
  added++;
  await sleep(400);
}

console.log(`\ndone. added=${added} skipped=${skipped} errors=${errors} / total=${slugs.length}`);
