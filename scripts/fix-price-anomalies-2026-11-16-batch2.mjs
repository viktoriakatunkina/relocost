// Вторая точечная партия — решение по 3 из 5 спорных позиций, вынесенных в
// первом отчёте (fix-price-anomalies-2026-11-16.mjs), по решению координатора:
//   - havana «Билет в кино» 60-85 → 250-500 ₽ (как у городов той же схемы
//     категорий: colombo/samarkand/aktau/bukhara/dushanbe/gyumri — там 250-700)
//   - havana «Коворкинг (день)» 105-190 → 650-950 ₽ (по аналогии с той же
//     группой городов, где коворкинг 425-1050 ₽, с учётом слабого сигнала
//     $9/день из WebSearch)
//   - gyumri «Разовый билет на транспорт» 5-6 → 15-25 ₽ (как у vanadzor,
//     сопоставимого по размеру армянского города)
// vanadzor и dushanbe «Разовый билет» — оставлены без изменений (решение
// координатора: недостаточно оснований менять).
//
// Запуск: node fix-price-anomalies-2026-11-16-batch2.mjs            (dry-run)
//         node fix-price-anomalies-2026-11-16-batch2.mjs --apply     (бэкап + запись)
import { createClient } from "@supabase/supabase-js";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const APPLY = process.argv.includes("--apply");
const HOME = os.homedir();
const SB_URL = fs.readFileSync(path.join(HOME, ".relocost/supabase_url"), "utf8").trim();
const SB_KEY = fs.readFileSync(path.join(HOME, ".relocost/supabase_service_role_key"), "utf8").trim();
const sb = createClient(SB_URL, SB_KEY);

const FIXES = [
  ["havana", "entertainment", "Билет в кино", 250, 500, "решение координатора 2026-11-16: поднять к уровню городов той же схемы категорий (250-700 ₽)"],
  ["havana", "entertainment", "Коворкинг (день)", 650, 950, "решение координатора 2026-11-16: поднять к уровню аналогов (425-1050 ₽), с учётом слабого сигнала $9/день"],
  ["gyumri", "transport", "Разовый билет на транспорт", 15, 25, "решение координатора 2026-11-16: поднять к уровню vanadzor (сопоставимый армянский город)"],
];

const { data: cities, error: cErr } = await sb
  .from("cities")
  .select("id, slug, name_ru")
  .in("slug", [...new Set(FIXES.map((f) => f[0]))]);
if (cErr) { console.error("ошибка чтения cities:", cErr); process.exit(1); }
const bySlug = new Map(cities.map((c) => [c.slug, c]));
for (const slug of new Set(FIXES.map((f) => f[0]))) {
  if (!bySlug.has(slug)) { console.error("город не найден:", slug); process.exit(1); }
}

const matched = [];
const notFound = [];
for (const [slug, category, item, newMin, newMax, note] of FIXES) {
  const city = bySlug.get(slug);
  const { data, error } = await sb
    .from("prices")
    .select("id, city_id, category, item_name_ru, price_min, price_max, updated_at")
    .eq("city_id", city.id)
    .eq("category", category)
    .eq("item_name_ru", item);
  if (error) { console.error("ошибка чтения prices:", slug, category, item, error); process.exit(1); }
  if (!data || data.length === 0) { notFound.push([slug, category, item]); continue; }
  if (data.length > 1) { console.error("НЕОЖИДАННО несколько строк на одну позицию:", slug, category, item, data); process.exit(1); }
  matched.push({ slug, cityName: city.name_ru, row: data[0], newMin, newMax, note });
}

if (notFound.length) {
  console.log("=== НЕ НАЙДЕНО (пропущено) ===");
  for (const [slug, category, item] of notFound) console.log(" ", slug, "|", category, "|", item);
}

console.log("\n=== ДИФФ (найдено", matched.length, "из", FIXES.length, ") ===");
for (const m of matched) {
  console.log(
    `  ${m.slug.padEnd(11)} ${m.row.category.padEnd(13)} ${m.row.item_name_ru.padEnd(30)} ${String(m.row.price_min).padStart(5)}-${String(m.row.price_max).padEnd(5)} -> ${String(m.newMin).padStart(5)}-${m.newMax}  [${m.note}]`
  );
}

if (!APPLY) {
  console.log("\n(dry-run, ничего не записано; для применения — флаг --apply)");
  process.exit(0);
}

const backupPath = path.join(HOME, ".relocost/backups", `prices_touched_rows_batch2_${Date.now()}.json`);
fs.writeFileSync(
  backupPath,
  JSON.stringify(matched.map((m) => ({ ...m.row, fix_note: m.note, city_slug: m.slug })), null, 2)
);
console.log("\nБэкап затронутых строк:", backupPath);

for (const m of matched) {
  const { error } = await sb
    .from("prices")
    .update({ price_min: m.newMin, price_max: m.newMax })
    .eq("id", m.row.id);
  if (error) { console.error("ошибка записи:", m.slug, m.row.item_name_ru, error); process.exit(1); }
}
console.log("Записано строк:", matched.length);

console.log("\n=== ПРОВЕРКА ПОСЛЕ ЗАПИСИ ===");
for (const m of matched) {
  const { data, error } = await sb
    .from("prices")
    .select("price_min, price_max, updated_at")
    .eq("id", m.row.id)
    .single();
  if (error) { console.error("ошибка проверки:", m.slug, error); continue; }
  const ok = data.price_min === m.newMin && data.price_max === m.newMax;
  console.log(`  ${m.slug.padEnd(11)} ${m.row.item_name_ru.padEnd(30)} ${data.price_min}-${data.price_max} ${ok ? "OK" : "!! MISMATCH"}`);
}
