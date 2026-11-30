// Блог: 3 статьи, продолжение контент-стратегического пивота блога (2026-11-11,
// см. CLAUDE.md "Контент-стратегия блога — приоритет темам"). Пятый раунд
// публикации, тот же паттерн, что в scripts/seed-3-blog-stambul-baku-belgrad-
// stoimost-zhizni-2027-nov2026.mjs (самый свежий образец): кластер «статистика/
// тренды» (теги "Стоимость жизни" + "Сравнения") — почти единственный источник
// измеримых кликов по пакету в блоге, приоритет — города, у которых уже есть
// доказанный спрос через статьи-сравнения в блоге, но НЕТ собственной
// "стоимость жизни в X"-статьи с тегом "Стоимость жизни".
//
// Проверка на дубли ПЕРЕД написанием: точечный запрос к blog_posts по slug
// (stoimost-zhizni-v-budapeshte-2027 / stoimost-zhizni-v-bangkoke-2027 /
// stoimost-zhizni-v-barselone-2027) — все три свободны. Запрос по title ILIKE
// "Будапешт"/"Бангкок"/"Барселон" нашел десятки существующих постов на эти
// города (в т.ч. budapesht-stoimost-zhizni-2026, тег "Личный опыт" — не
// "Стоимость жизни", та же картина, что была с Алматы/Минском/Стамбулом/Баку/
// Белградом), но НИ ОДНОГО с заголовком формата "Стоимость жизни в X 2027" и
// тегом "Стоимость жизни". Будапешт/Бангкок/Барселона — города, под которые
// существующие статьи-сравнения в блоге уже есть (prague-vs-budapest,
// belgrad-ili-budapesht-2026; dubai-vs-bangkok-dlya-pereezda-2026,
// bangkok-ili-pattaya-gde-deshevle-zhit-2026, bangkok-vs-chiangmai-gde-luchshe-
// 2026; barselona-vs-madrid-pereezd-2026, lissabon-vs-barselona-dlya-pereezda-
// 2026) — ровно тот сигнал спроса, под который нужна собственная цена-страница.
//
// Данные о ценах — таблица prices (category/item_name_ru/price_min/price_max,
// уже в рублях), city_id Будапешт (7a036a62-7984-4d36-b84d-aa4d8b34ddc8),
// Бангкок (6f10d03e-0a61-4a2c-aa5f-444cac8fcd03), Барселона (a79a5edd-0253-
// 40c1-b2ae-cc37c4622f62), снято 11.11.2026. Household-множители для пары/
// семьи — та же формула калькулятора из lib/household.ts, что и во всех
// предыдущих раундах (food: adults*1.0+children*0.6, transport:
// adults*1.0+children*0.3, utilities: 1+(adults-1)*0.15+children*0.05, rent:
// 1.4 при children>0) — пересчет проверен вручную построчно для каждого
// города, суммы в "Разбивке по категориям" сходятся с суммой в "Быстром
// ответе".
//
// Курсы валют (ЦБ РФ на 11 ноября 2026, проверено прямым запросом к
// cbr.ru/scripts/XML_daily.asp): HUF 100 форинтов = 25,5632 ₽ (1 HUF ≈
// 0,255632 ₽); THB 10 бат = 24,7211 ₽ (1 THB ≈ 2,47211 ₽); EUR 1 евро =
// 92,3966 ₽.
// Numbeo Budapest (last update 10.11.2026), Numbeo Bangkok (last update
// 10.11.2026), Numbeo Barcelona (last update 11.11.2026) — использованы для
// сверки диапазонов аренды/ЖКХ/транспорта (через WebFetch конкретных позиций:
// 1BR в центре/на окраине, ЖКХ, интернет, мобильный тариф, обед, проездной) и
// для средней чистой зарплаты (самооценка пользователей, НЕ официальная
// статистика — выборка Numbeo смещена к более высокооплачиваемым профессиям):
// Будапешт 583 495,16 Ft (≈149 200 ₽), Бангкок 20 002,62 THB (≈49 400 ₽),
// Барселона €2 151,77 (≈198 800 ₽).
//
// Виза — ВАЖНЫЙ найденный нюанс (аналог истории с Азербайджаном в прошлом
// раунде): lib/visa.ts помечает Таиланд как "visa_free" с комментарием
// "безвиз до 60 дней" (verifiedAt 2026-09-29). Прямой WebSearch/WebFetch
// (tisland.travel, travelto.ru) подтвердил, что с 15 СЕНТЯБРЯ 2026 ГОДА
// безвизовый срок для граждан России сокращен кабмином Таиланда с 60 до
// 30 ДНЕЙ за одну поездку (решение от 19.05.2026, вступило в силу позже) —
// то есть ровно в момент verifiedAt в lib/visa.ts 60-дневный режим еще
// действовал, но перестал действовать до публикации этой статьи. Текст
// статьи использует актуальные 30 дней с явной оговоркой про изменение;
// lib/visa.ts НЕ редактировался в рамках этой задачи (только бинарное поле
// visa_free/visa_required, комментарий о количестве дней не часть типа) —
// отдельная инженерная правка комментария вне контента блога.
// Венгрия — Шенген, виза категории C, безвиз НЕТ (lib/visa.ts, verifiedAt
// 2026-09-29, подтверждено WebSearch: сбор ~90 €, срок рассмотрения от 15
// дней). Испания — Шенген, виза категории C, безвиз НЕТ (lib/visa.ts,
// verifiedAt 2026-09-29, подтверждено WebSearch: в основном однократные
// краткосрочные визы, сбор ~7 500 ₽, EES-биометрия с 12.10.2025).
//
// Рейсы из Москвы — WebSearch по агрегаторам (Aviasales/Skyscanner/Uniticket/
// Trip.com) на начало-середину ноября 2026: Будапешт и Барселона — ПРЯМЫХ
// рейсов из России нет с 2022 года (аэропространство ЕС закрыто для
// российских авиакомпаний), только с пересадкой (Будапешт — через Белград/
// Стамбул/Баку; Барселона — в основном через Стамбул); Бангкок — прямой рейс
// "Аэрофлота" SU270/SU272 существует, ~9ч20м в пути, несколько раз в неделю.
// Везде в тексте статей — явная оговорка, что цена зависит от даты/загрузки
// рейса.
//
// Пишет в blog_posts через service-role REST (тот же паттерн, что в
// предыдущих раундах), читает локальный .md в формате
// SEO_TITLE/SEO_DESCRIPTION/READ_TIME + ---CONTENT---.
//
// Запуск: node scripts/seed-3-blog-budapest-bangkok-barcelona-stoimost-zhizni-2027-nov2026.mjs           (dry-run)
//         node scripts/seed-3-blog-budapest-bangkok-barcelona-stoimost-zhizni-2027-nov2026.mjs --live    (реальная запись)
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
  "stoimost-zhizni-v-budapeshte-2027": { city: "budapest", country_slug: "hungary", tag: "Стоимость жизни" },
  "stoimost-zhizni-v-bangkoke-2027": { city: "bangkok", country_slug: "thailand", tag: "Стоимость жизни" },
  "stoimost-zhizni-v-barselone-2027": { city: "barcelona", country_slug: "spain", tag: "Стоимость жизни" },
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
