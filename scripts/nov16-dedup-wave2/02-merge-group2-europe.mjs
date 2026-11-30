// Волна дедупликации 2026-11-16 (часть 2), группа 2: "Стоимость жизни в Европе"
// — 2 тонких статьи-таблицы. Победитель — stoimost-zhizni-v-evrope-2026-tablitsa
// (по городам, конкретнее для сценария переезда), проигравший —
// stoimost-zhizni-v-evrope-sravnenie-2026 (по странам).
//
// Перед unpublish проигравшего переносим в победителя 4 страны, которых там
// не было вообще (Италия, Греция, Румыния, Болгария) — у них в проигравшей
// статье была полная строка данных (аренда столицы + обед в ресторане +
// транспорт/мес + полный бюджет на человека). Австрию и Норвегию НЕ переносим:
// в проигравшей статье у них отсутствуют данные по транспорту и полному
// бюджету (таблицы неполные для этих двух стран) — переносить только аренду
// значило бы создавать новую таблицу с пропусками, решили не выдумывать
// недостающие цифры.
//
// Запуск: node scripts/nov16-dedup-wave2/02-merge-group2-europe.mjs [--apply]
import fs from "node:fs";
import os from "node:os";

const HOME = os.homedir();
const SB_URL = fs.readFileSync(`${HOME}/.relocost/supabase_url`, "utf8").trim();
const SB_KEY = fs.readFileSync(`${HOME}/.relocost/supabase_service_role_key`, "utf8").trim();
const headers = {
  apikey: SB_KEY,
  Authorization: `Bearer ${SB_KEY}`,
  "Content-Type": "application/json",
  Prefer: "return=representation",
};

const APPLY = process.argv.includes("--apply");
const SLUG = "stoimost-zhizni-v-evrope-2026-tablitsa";

const res = await fetch(`${SB_URL}/rest/v1/blog_posts?slug=eq.${SLUG}&select=id,slug,content_md`, {
  headers,
});
const rows = await res.json();
if (!rows.length) {
  console.error("NOT FOUND:", SLUG);
  process.exit(1);
}
const row = rows[0];
let content = row.content_md;

const NEW_SECTION =
  "## Другие страны региона\n\n" +
  "Данные ниже — по столицам, из отдельного расчета по странам (не по городам, как в таблицах выше), поэтому состав колонок другой.\n\n" +
  "| Страна (столица) | Аренда 1-комн (столица) | Обед в ресторане | Транспорт/мес | Бюджет на 1 чел, мин/комфортно |\n" +
  "|-------|--------------|---------|-------------|-----------|\n" +
  "| Италия (Рим) | €1 400 | €12-22 | €35-55 | €1 800 / €3 500+ |\n" +
  "| Греция (Афины) | €900 | €9-16 | €30 | €1 200 / €2 200+ |\n" +
  "| Румыния (Бухарест) | €600 | €5-10 | €10-20 | €800 / €1 600+ |\n" +
  "| Болгария (София) | €600 | €4-9 | €15-25 | €700 / €1 400+ |\n\n" +
  "---\n\n";

const ANCHOR = "## Итог";

if (!content.includes("## Другие страны региона")) {
  if (!content.includes(ANCHOR)) {
    console.error("ABORT: '## Итог' anchor not found, content may have changed since audit");
    process.exit(1);
  }
  content = content.replace(ANCHOR, NEW_SECTION + ANCHOR);
} else {
  console.log("Section 'Другие страны региона' already present, skipping insert");
}

// Короткое дополнение к выводу — упоминаем 4 новые страны.
const ITOG_ANCHOR =
  "Считай точно на RELOCOST.RU.";
const ITOG_ADDITION =
  " Из других крупных стран региона: Болгария и Румыния — на уровне Балкан по цене ($700-1600), Греция — чуть дороже Балкан ($1200-2200+), Италия — на уровне Испании/Португалии ($1800-3500+).";

if (!content.includes("Болгария и Румыния — на уровне Балкан")) {
  if (!content.includes(ITOG_ANCHOR)) {
    console.error("ABORT: Итог anchor not found");
    process.exit(1);
  }
  content = content.replace(ITOG_ANCHOR, ITOG_ANCHOR + ITOG_ADDITION);
} else {
  console.log("Итог already updated, skipping");
}

if (content === row.content_md) {
  console.log("No changes needed — content already up to date.");
  process.exit(0);
}

console.log(`Content length: ${row.content_md.length} -> ${content.length}`);

if (!APPLY) {
  console.log("[dry-run] no writes. Запустите с --apply.");
  process.exit(0);
}

const patchRes = await fetch(`${SB_URL}/rest/v1/blog_posts?id=eq.${row.id}`, {
  method: "PATCH",
  headers,
  body: JSON.stringify({ content_md: content }),
});
if (!patchRes.ok) {
  console.error("PATCH FAILED:", await patchRes.text());
  process.exit(1);
}
console.log("Winner content updated:", SLUG);
