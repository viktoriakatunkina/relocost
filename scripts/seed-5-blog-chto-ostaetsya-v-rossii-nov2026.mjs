// Блог: 5 YMYL-статей по болям релокантов, НЕ привязанным к конкретной стране
// назначения — что человек оставляет в России при переезде (карта «Мир»,
// долги/штрафы/приставы, наследство, материнский капитал, трудовой
// стаж/пенсия при удаленке на зарубежную компанию). 2026-11-16, задача
// Виктории по итогам собственного исследования незакрытых тем блога.
//
// Почему эти темы и почему именно так:
// - Тег у всех пяти — "Стоимость жизни": по правилу CLAUDE.md "Контент-
//   стратегия блога — приоритет темам" (2026-11-11) только кластер
//   "статистика/тренды" (теги "Стоимость жизни"/"Сравнения") дает измеримые
//   клики по пакету; кластер "IT/цифровой кочевник" — нулевую конверсию.
//   Прецедент тега "Стоимость жизни" без city_id/country_slug уже есть в
//   живых данных (напр. zhizn-v-argentine-dlya-rossiyan-2026,
//   zhizn-v-indii-dlya-rossiyan-2026) — это не новый паттерн.
// - city_id/country_slug у всех пяти — null: темы принципиально не привязаны
//   к стране назначения (деньги/закон/выплаты остаются в России вне
//   зависимости от того, куда уехал человек).
// - Inline-калькулятор (маркер ```calc```, см. components/blog/
//   InlineCityCalculator.tsx и app/[locale]/blog/[slug]/page.tsx) встроен в
//   каждую статью на конкретный популярный город-пример — город выбран как
//   иллюстрация к конкретной боли статьи, а не как тема самой статьи:
//     1) карта «Мир» → Ереван (yerevan) — сколько наличных нужно на первый
//        месяц, если карта не сработала
//     2) долги/штрафы/приставы → Тбилиси (tbilisi) — бюджет жизни с нуля
//        после того, как долги закрыты
//     3) наследство → Пхукет (phuket) — на сколько месяцев хватит денег от
//        продажи квартиры
//     4) материнский капитал → Анталья (antalya) — семейный бюджет переезда
//        с детьми (виджет поддерживает переключение на пресет "Семья с
//        ребенком" прямо в статье)
//     5) стаж/пенсия при удаленке → Алматы (almaty) — нейтральный популярный
//        город, осознанно НЕ из кластера "digital nomad" (см. CLAUDE.md:
//        этот кластер дает 0% кликов по пакету, решение Виктории от
//        2026-11-11 не развивать его дальше ни в каком виде, включая просто
//        визуальную ассоциацию через город-иллюстрацию)
//   Все 5 city slug проверены точечным select по cities перед записью скрипта
//   (yerevan/tbilisi/phuket/antalya/almaty — существуют, у каждого есть
//   строки в prices по категориям rent/food).
// - Cover: cover_url оставлен null у всех пяти — без city_id естественного
//   "лица" для статьи нет (BlogCard.tsx сам подставит дефолтный Unsplash по
//   ключевым словам в slug либо градиент-фоллбэк, см. lib/blog.ts
//   defaultCoverUrl/coverGradient — это штатное поведение для статей без
//   фото, не костыль этого скрипта).
// - Цифры в тексте проверены WebSearch на актуальность по состоянию на
//   11-16.11.2026 (указ №706 о вывозе наличных, статус карты «Мир» по
//   странам, ставки НДФЛ для нерезидентов, маткапитал 2026 после индексации
//   5,6% с 1 февраля, МРОТ 2026 и стоимость балла ИПК, пенсионный возраст
//   2026) — везде, где база расходится между источниками или
//   пересматривается (указ №706 — тема, которую параллельно правит другой
//   агент), текст явно просит "уточняйте актуальные требования", а не
//   выдает единственную цифру как гарантированную.
//
// Формат локального .md — тот же, что у предыдущих волн (SEO_TITLE/
// SEO_DESCRIPTION/READ_TIME + ---CONTENT---), парсер идентичен
// scripts/seed-2-blog-almaty-minsk-stoimost-zhizni-2027-nov2026.mjs.
//
// Запуск: node scripts/seed-5-blog-chto-ostaetsya-v-rossii-nov2026.mjs           (dry-run)
//         node scripts/seed-5-blog-chto-ostaetsya-v-rossii-nov2026.mjs --live    (реальная запись, по одной строке)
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
console.log(LIVE ? "LIVE — will INSERT into blog_posts (по одной строке)" : "DRY RUN — no writes (pass --live)");

// city — slug для editorial-маркера ```calc``` (только иллюстрация, НЕ
// city_id/country_slug самой статьи — те осознанно null, см. комментарий выше).
const POSTS = {
  "karta-mir-za-granitsey-2026": { calcCity: "yerevan" },
  "dolgi-shtrafy-pristava-posle-pereezda-2026": { calcCity: "tbilisi" },
  "nasledstvo-v-rossii-iz-za-granitsy-2026": { calcCity: "phuket" },
  "materinskiy-kapital-pri-pereezde-za-granitsu-2026": { calcCity: "antalya" },
  "trudovoy-stazh-pensiya-udalenka-zarubezhnaya-kompaniya-2026": { calcCity: "almaty" },
};

const TAG = "Стоимость жизни";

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

// Чистый заголовок для H1/title (без "| Relocost" и без всего, что после
// первого "#" в теле) — берем первую строку "# ..." из самого content_md,
// это и есть каноничный display title (см. lib/blog.ts displayBlogTitle —
// title в БД должен быть ЧИСТЫМ заголовком, а не seo_title с суффиксом,
// см. разбор живого поста minsk-ili-moskva-2026 перед написанием скрипта).
function extractH1(body) {
  const m = body.match(/^#\s+(.+)$/m);
  if (!m) throw new Error("No H1 found in body");
  return m[1].trim();
}

async function loadCities(slugs) {
  const wanted = [...new Set(slugs.filter(Boolean))];
  if (!wanted.length) return new Map();
  const res = await fetchWithRetry(
    `${SB_URL}/rest/v1/cities?select=id,slug&slug=in.(${wanted.join(",")})`,
    { headers },
  );
  const rows = await res.json();
  return new Map(rows.map((r) => [r.slug, r]));
}

const slugs = Object.keys(POSTS);
const calcCitySlugs = Object.values(POSTS).map((p) => p.calcCity);
const calcCityBySlug = await loadCities(calcCitySlugs);

// Проверка на дубль маркера города — если slug в calcCity не нашелся в
// cities, лучше остановиться сразу, чем опубликовать статью с нерабочим
// виджетом (на проде markerSlug без найденного города просто не покажет
// калькулятор, но лучше поймать это на этапе сида).
for (const [slug, meta] of Object.entries(POSTS)) {
  if (!calcCityBySlug.has(meta.calcCity)) {
    console.error(`✗ ${slug}: calcCity "${meta.calcCity}" не найден в cities — проверь slug`);
    process.exit(1);
  }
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
  const displayTitle = extractH1(body);

  const row = {
    title: displayTitle,
    slug,
    tag: TAG,
    read_time: parseInt(fm.READ_TIME ?? "12", 10),
    content_md: body,
    seo_title: fm.SEO_TITLE,
    seo_description: fm.SEO_DESCRIPTION ?? null,
    country_slug: null,
    city_id: null,
    cover_url: null,
    cover_unsplash_id: null,
    cover_author_name: null,
    cover_author_url: null,
    published: true,
    created_at: new Date(base - i * 3600 * 1000).toISOString(),
  };

  const calcCityId = calcCityBySlug.get(meta.calcCity)?.id;

  if (!LIVE) {
    const hasMarker = body.includes("```calc\ncity: " + meta.calcCity);
    console.log(
      `[dry] + ${slug}\n` +
        `  title: «${displayTitle}»\n` +
        `  calc widget: city=${meta.calcCity} (id=${calcCityId}) marker-ok=${hasMarker}\n` +
        `  tag="${row.tag}" city_id=null country_slug=null | ${row.content_md.length} симв.\n` +
        `  intro: ${body.split("\n\n").slice(1, 3).join(" / ").slice(0, 280)}...\n`,
    );
    added++;
    continue;
  }

  await fetchWithRetry(`${SB_URL}/rest/v1/blog_posts`, {
    method: "POST",
    headers,
    body: JSON.stringify(row),
  });
  console.log(`+ ${slug} (calc city=${meta.calcCity})`);
  added++;
  await sleep(500);
}

console.log(`\ndone. added=${added} skipped=${skipped} errors=${errors} / total=${slugs.length}`);
