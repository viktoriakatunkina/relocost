// ============================================================
// Relocost.ru — добавляет конкретный, с цифрой из самой статьи, CTA
// на калькулятор города/страны внутрь 12 новых инфостатей блога
// (9-15 ноября 2026, волна "стоимость жизни в X 2027" + 2 сравнения +
// 2 рейтинга). Контекст: трафик на эти статьи почти удвоился, но клики
// по платным пакетам упали — гипотеза: нет прямого CTA с конкретной
// цифрой, только мягкие внутритекстовые ссылки и "читайте также".
//
// Для каждой статьи вставляются 2 CTA-абзаца:
//   1) после раздела с бюджетом/итоговой таблицей (не в начале статьи)
//   2) ближе к концу, перед заключением/FAQ
// Числа в CTA берутся из live content_md статьи на момент запуска
// (regex по markdown-таблицам), а не захардкожены — если live-данные
// в Supabase изменились, скрипт использует актуальные цифры.
//
// Идемпотентность: если в content_md уже есть фраза "Посчитайте за 2
// минуты" — статья пропускается (считаем, что CTA уже добавлен).
//
// Запуск:
//   node scripts/add-numeric-city-cta-nov2026.mjs            # dry-run (по умолчанию)
//   node scripts/add-numeric-city-cta-nov2026.mjs --dry-run  # то же явно
//   node scripts/add-numeric-city-cta-nov2026.mjs --live     # реальные PATCH, по одной статье за раз
// ============================================================
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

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

const LIVE = process.argv.includes("--live");
console.log(LIVE ? "LIVE — will PATCH content_md (по одной статье)" : "DRY RUN — нет записи (передайте --live чтобы применить)");

const IDEMPOTENCY_MARKER = "Посчитайте за 2 минуты";

async function fetchWithRetry(url, opts, retries = 4, backoffMs = 1500) {
  for (let attempt = 1; attempt <= retries; attempt++) {
    const res = await fetch(url, opts);
    if (res.ok) return res;
    const body = await res.text();
    console.error(`  attempt ${attempt}/${retries} failed: ${res.status} ${body.slice(0, 300)}`);
    if (attempt < retries) await new Promise((r) => setTimeout(r, backoffMs * attempt));
    else throw new Error(`Giving up after ${retries} attempts: ${res.status}`);
  }
}

// Точечный select по одному slug — НЕ select * по всей таблице.
async function fetchPost(slug) {
  const res = await fetchWithRetry(
    `${SB_URL}/rest/v1/blog_posts?select=id,slug,title,content_md&slug=eq.${slug}`,
    { headers },
  );
  const rows = await res.json();
  return rows[0] ?? null;
}

async function updatePost(slug, content_md) {
  const res = await fetchWithRetry(
    `${SB_URL}/rest/v1/blog_posts?slug=eq.${slug}`,
    { method: "PATCH", headers, body: JSON.stringify({ content_md }) },
  );
  return res.json();
}

// ─── helpers: парсинг markdown-таблиц в live content_md ───────────────────

// Находит строку таблицы, где первая ячейка === label, возвращает
// остальные ячейки (без ** и пробелов по краям).
function findRowCells(content, label) {
  const lines = content.split("\n");
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed.startsWith("|")) continue;
    const cells = trimmed
      .split("|")
      .map((c) => c.trim().replace(/^\*\*|\*\*$/g, "").trim())
      .filter((c) => c.length > 0);
    if (cells[0] === label) return cells.slice(1);
  }
  return null;
}

// "Стоимость жизни в Алматы 2027: ..." / "...в Бангкоке в 2027 году..."
// → локативная форма названия города ("Алматы", "Бангкоке").
function extractLocativeFromTitle(title) {
  const m = title.match(/Стоимость жизни в ([^\d:]+)/);
  if (!m) return null;
  return m[1].trim().replace(/\s+в$/u, "").trim();
}

// "...в [калькуляторе Алматы](/city/almaty)..." → "Алматы" (родительный падеж).
// В статье обычно несколько таких ссылок, включая более длинный вариант
// "калькуляторе стоимости жизни Алматы" (во вступлении) — предпочитаем
// короткую "чистую" форму (просто название города), чтобы не задвоить
// идею "стоимость жизни" внутри собственного CTA-предложения.
function extractGenitiveForCalculator(content, citySlug) {
  const re = new RegExp(`калькуляторе ([^\\]]+)\\]\\(/city/${citySlug}\\)`, "g");
  const matches = [...content.matchAll(re)].map((m) => m[1].trim());
  if (matches.length === 0) return null;
  const clean = matches.find((m) => !m.includes("стоимост") && m !== "Relocost");
  return clean ?? matches[0];
}

function insertAfterHeading(content, heading, block) {
  const idx = content.indexOf(heading);
  if (idx === -1) return { content, ok: false, reason: `heading не найден: "${heading}"` };
  const nextHeadingIdx = content.indexOf("\n## ", idx + heading.length);
  const insertAt = nextHeadingIdx === -1 ? content.length : nextHeadingIdx;
  const before = content.slice(0, insertAt).replace(/\s+$/u, "");
  const after = content.slice(insertAt);
  const next = `${before}\n\n${block.trim()}\n${after.startsWith("\n") ? after : "\n" + after}`;
  return { content: next, ok: true };
}

function insertBeforeHeading(content, heading, block) {
  const idx = content.indexOf(heading);
  if (idx === -1) return { content, ok: false, reason: `heading не найден: "${heading}"` };
  const before = content.slice(0, idx).replace(/\s+$/u, "");
  const after = content.slice(idx);
  const next = `${before}\n\n${block.trim()}\n\n${after}`;
  return { content: next, ok: true };
}

// ─── 8 статей "стоимость жизни в X 2027" — общий шаблон ────────────────────

const CITY_ARTICLES = [
  { blogSlug: "stoimost-zhizni-v-almaty-2027", citySlug: "almaty" },
  { blogSlug: "stoimost-zhizni-v-minske-2027", citySlug: "minsk" },
  { blogSlug: "stoimost-zhizni-v-stambule-2027", citySlug: "istanbul" },
  { blogSlug: "stoimost-zhizni-v-baku-2027", citySlug: "baku" },
  { blogSlug: "stoimost-zhizni-v-belgrade-2027", citySlug: "belgrade" },
  { blogSlug: "stoimost-zhizni-v-budapeshte-2027", citySlug: "budapest" },
  { blogSlug: "stoimost-zhizni-v-bangkoke-2027", citySlug: "bangkok" },
  { blogSlug: "stoimost-zhizni-v-barselone-2027", citySlug: "barcelona" },
];

function buildCityArticleCTAs(post, citySlug) {
  const loc = extractLocativeFromTitle(post.title);
  const gen = extractGenitiveForCalculator(post.content_md, citySlug);
  const personRange = findRowCells(post.content_md, "1 человек")?.[0];
  const familyRange = findRowCells(post.content_md, "Семья с ребенком")?.[0];

  if (!loc || !gen || !personRange || !familyRange) {
    return {
      ok: false,
      reason: `не удалось извлечь данные: loc=${loc} gen=${gen} person=${personRange} family=${familyRange}`,
    };
  }

  const cta1 = `---\n\n**Хотите точный бюджет переезда в ${loc} с учетом вашей семьи?** Диапазон ${personRange} в месяц на человека — это усреднение по городу целиком. Посчитайте за 2 минуты точную смету под ваш состав семьи, привычки и район в [калькуляторе Relocost по ${gen}](/city/${citySlug}) →`;

  const cta2 = `---\n\n**Прежде чем решать — проверьте цифры под свою семью.** Для семьи с ребенком в ${loc} эконом-бюджет — ${familyRange} в месяц, но точная сумма зависит от района и возраста ребенка. Посчитайте за 2 минуты в [калькуляторе ${gen}](/city/${citySlug}) →`;

  return {
    ok: true,
    headingAfter: "## Разбивка по категориям",
    headingBefore: "## Итог",
    cta1,
    cta2,
  };
}

// ─── 2 статьи-сравнения городов ────────────────────────────────────────────

function buildTashkentAlmatyCTAs(post) {
  const row = findRowCells(post.content_md, "1 человек");
  if (!row || row.length < 2) return { ok: false, reason: `не найдена строка "1 человек": ${row}` };
  const [tashRange, almatyRange] = row;

  const cta1 = `---\n\n**Хотите точную разницу в бюджете под свою ситуацию, а не усредненные ${tashRange} против ${almatyRange}?** Посчитайте за 2 минуты отдельно для [Ташкента](/city/tashkent) и [Алматы](/city/almaty) с учетом состава семьи и привычек →`;

  const cta2 = `---\n\n**Так Ташкент или Алматы — лично для вас?** Сравните оба города бок к боку с актуальными цифрами в [сравнении Ташкент vs Алматы на Relocost](/compare/tashkent-vs-almaty) или сразу посчитайте точный бюджет для [Ташкента](/city/tashkent) и [Алматы](/city/almaty) →`;

  return {
    ok: true,
    headingAfter: "## Быстрый ответ: бюджет на месяц",
    headingBefore: "## FAQ",
    cta1,
    cta2,
  };
}

function buildMinskAstanaCTAs(post) {
  const row = findRowCells(post.content_md, "1 человек");
  if (!row || row.length < 2) return { ok: false, reason: `не найдена строка "1 человек": ${row}` };
  const [minskRange, astanaRange] = row;

  const cta1 = `---\n\n**Хотите точную разницу в бюджете под свою ситуацию, а не усредненные ${minskRange} против ${astanaRange}?** Посчитайте за 2 минуты отдельно для [Минска](/city/minsk) и [Астаны](/city/astana) с учетом состава семьи и привычек →`;

  const cta2 = `---\n\n**Так Минск или Астана — лично для вас?** Сравните оба города бок к боку с актуальными цифрами в [сравнении Минск vs Астана на Relocost](/compare/minsk-vs-astana) или сразу посчитайте точный бюджет для [Минска](/city/minsk) и [Астаны](/city/astana) →`;

  return {
    ok: true,
    headingAfter: "## Бюджет на месяц: точные цифры",
    headingBefore: "## FAQ",
    cta1,
    cta2,
  };
}

// ─── 2 статьи-рейтинга ──────────────────────────────────────────────────────

function buildTop10CTAs(post) {
  // Сверяем, что ключевые цифры из таблицы диапазона все еще в тексте —
  // если расклад изменился, лучше пропустить статью, чем вставить CTA
  // с цифрами, которых больше нет на странице.
  const required = ["100 000 ₽", "101 500 ₽", "104 900 ₽"];
  const missing = required.filter((s) => !post.content_md.includes(s));
  if (missing.length) {
    return { ok: false, reason: `не найдены ожидаемые цифры в таблице: ${missing.join(", ")}` };
  }

  const cta1 = `---\n\n**Хотите не усредненный диапазон, а точную цифру под свой бюджет?** Посчитайте за 2 минуты в калькуляторе Relocost: [Прага](/city/prague) — от 100 000 ₽, [Малага](/city/malaga) — от 101 500 ₽, [Аделаида](/city/adelaide) — от 104 900 ₽ →`;

  const cta2 = `---\n\n**Прежде чем выбирать город из рейтинга — проверьте реальные цифры под себя.** Диапазон 100 000–107 000 ₽ — это усреднение по 254 городам базы; точный бюджет для вашей семьи и привычек считается в [калькуляторе Relocost](/) за 2 минуты, без регистрации →`;

  return {
    ok: true,
    headingAfter: "## Быстрый ответ: топ-10 городов диапазона",
    headingBefore: "## FAQ",
    cta1,
    cta2,
  };
}

function buildReytingStranCTAs(post) {
  const required = ["56 300", "50 300"];
  const missing = required.filter((s) => !post.content_md.includes(s));
  if (missing.length) {
    return { ok: false, reason: `не найдены ожидаемые цифры: ${missing.join(", ")}` };
  }

  const cta1 = `---\n\n**Хотите не усредненный диапазон по стране, а точный бюджет под свою семью?** Посчитайте за 2 минуты в калькуляторе Relocost по [Армении](/country/armenia) (от 56 300 ₽ на человека, Ереван) или [Грузии](/country/georgia) (от 50 300 ₽, Тбилиси) →`;

  const cta2 = `---\n\n**Прежде чем выбирать страну — проверьте реальные цифры под свою ситуацию.** Казахстан и Беларусь сейчас дают больше всего кликов по платным пакетам Relocost — проверьте бюджет для [Алматы](/city/almaty) или [Минска](/city/minsk) за 2 минуты →`;

  return {
    ok: true,
    headingAfter: "## Итоговая сравнительная таблица",
    headingBefore: "## Итог",
    cta1,
    cta2,
  };
}

// ─── сборка полного списка задач ───────────────────────────────────────────

const TASKS = [
  ...CITY_ARTICLES.map(({ blogSlug, citySlug }) => ({
    slug: blogSlug,
    build: (post) => buildCityArticleCTAs(post, citySlug),
  })),
  { slug: "tashkent-ili-almaty-2027", build: buildTashkentAlmatyCTAs },
  { slug: "minsk-ili-astana-2027", build: buildMinskAstanaCTAs },
  { slug: "top-10-gorodov-byudzhet-100000-150000-2027", build: buildTop10CTAs },
  { slug: "reyting-stran-dlya-pereezda-iz-rossii-2027", build: buildReytingStranCTAs },
];

// ─── основной цикл ─────────────────────────────────────────────────────────

async function main() {
  const backups = [];
  let okCount = 0;
  let skipCount = 0;
  let errCount = 0;

  for (const task of TASKS) {
    console.log(`\n=== ${task.slug} ===`);
    const post = await fetchPost(task.slug);
    if (!post) {
      console.error("  ✗ статья не найдена в blog_posts");
      errCount++;
      continue;
    }

    if (post.content_md.includes(IDEMPOTENCY_MARKER)) {
      console.log("  skip — CTA уже добавлен ранее (найдена фраза-маркер)");
      skipCount++;
      continue;
    }

    const built = task.build(post);
    if (!built.ok) {
      console.error(`  ✗ не могу собрать CTA: ${built.reason}`);
      errCount++;
      continue;
    }

    let step1 = insertAfterHeading(post.content_md, built.headingAfter, built.cta1);
    if (!step1.ok) {
      console.error(`  ✗ вставка CTA №1 не удалась: ${step1.reason}`);
      errCount++;
      continue;
    }
    let step2 = insertBeforeHeading(step1.content, built.headingBefore, built.cta2);
    if (!step2.ok) {
      console.error(`  ✗ вставка CTA №2 не удалась: ${step2.reason}`);
      errCount++;
      continue;
    }

    console.log(`  CTA №1 (после "${built.headingAfter}"):`);
    console.log("  " + built.cta1.replace(/\n/g, "\n  "));
    console.log(`\n  CTA №2 (перед "${built.headingBefore}"):`);
    console.log("  " + built.cta2.replace(/\n/g, "\n  "));
    console.log(`\n  было: ${post.content_md.length} симв. → станет: ${step2.content.length} симв.`);

    if (LIVE) {
      backups.push({ slug: post.slug, content_md: post.content_md });
      const res = await updatePost(post.slug, step2.content);
      if (Array.isArray(res) && res.length > 0) {
        console.log("  ✓ записано в Supabase");
        okCount++;
      } else {
        console.error("  ✗ PATCH вернул неожиданный ответ:", JSON.stringify(res).slice(0, 300));
        errCount++;
      }
    } else {
      okCount++;
    }
  }

  if (LIVE && backups.length > 0) {
    const stamp = new Date().toISOString().replace(/[:.]/g, "-");
    const backupPath = path.join(HOME, ".relocost", `blog-numeric-cta-backup-${stamp}.json`);
    fs.writeFileSync(backupPath, JSON.stringify(backups, null, 2), "utf8");
    console.log(`\nbackup сохранен: ${backupPath} (${backups.length} статей)`);
  }

  console.log(`\ndone. ok=${okCount} skip=${skipCount} errors=${errCount} / total=${TASKS.length}`);
}

await main();
