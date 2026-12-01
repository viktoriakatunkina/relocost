// Проверка покрытия падежных словарей локальным списком городов и стран.
// Без сети и без БД. Запуск:  node scripts/check-cases.mjs
// Выход 0 — все слаги покрыты, 1 — есть пробелы (SEO-аудит 2026-11-30, R-01).
//
// Локальный список городов собирается из того, что лежит в репозитории:
//   - объекты городов в scripts/*.mjs (name_ru, name_en, slug [+ country_*]);
//   - стартовые 10 городов из supabase/migrations/*seed_initial_cities.sql.
// Города, добавленные в БД вручную мимо репозитория, так не поймать —
// для них передайте файл со слагами (по одному в строке), например выгрузку
// из sitemap:  node scripts/check-cases.mjs --cities=/path/slugs.txt
//              node scripts/check-cases.mjs --countries=/path/country-slugs.txt
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadCityPrep, loadCountryCases, missingCases } from "./lib/cases-coverage.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const arg = (name) =>
  process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);

const cities = new Set();
const countries = new Set();

const scriptsDir = path.join(ROOT, "scripts");
for (const f of fs.readdirSync(scriptsDir)) {
  if (!/\.mjs$/.test(f)) continue;
  const t = fs.readFileSync(path.join(scriptsDir, f), "utf8");
  for (const m of t.matchAll(
    /name_ru:\s*["'`][^"'`]+["'`],\s*name_en:\s*["'`][^"'`]+["'`],\s*slug:\s*["'`]([a-z0-9-]+)["'`]/g,
  ))
    cities.add(m[1]);
  for (const m of t.matchAll(
    /country_ru:\s*["'`][^"'`]+["'`],\s*country_en:\s*["'`][^"'`]+["'`],\s*country_slug:\s*["'`]([a-z0-9-]+)["'`]/g,
  ))
    countries.add(m[1]);
}

const migDir = path.join(ROOT, "supabase/migrations");
for (const f of fs.readdirSync(migDir)) {
  if (!/seed_initial_cities\.sql$/.test(f)) continue;
  const t = fs.readFileSync(path.join(migDir, f), "utf8");
  // ('Тбилиси', 'Tbilisi', 'tbilisi',\n 'Грузия', 'Georgia', 'georgia',
  for (const m of t.matchAll(
    /\(\s*'[^']+',\s*'[^']+',\s*'([a-z0-9-]+)',\s*'[^']+',\s*'[^']+',\s*'([a-z0-9-]+)'/g,
  )) {
    cities.add(m[1]);
    countries.add(m[2]);
  }
}

for (const [name, set] of [["cities", cities], ["countries", countries]]) {
  const p = arg(name);
  if (!p) continue;
  for (const line of fs.readFileSync(p, "utf8").split("\n")) {
    const s = line.trim();
    if (s) set.add(s);
  }
}

const prep = loadCityPrep(ROOT);
const countryCases = loadCountryCases(ROOT);
const miss = missingCases({ citySlugs: [...cities], countrySlugs: [...countries] }, ROOT);

let bad = 0;
// Формат значений PREP: предлог + слово(а), без «ё».
for (const [slug, v] of prep) {
  if (!/^(в|во|на) \S/.test(v) || /ё/i.test(v)) {
    console.error(`PREP[${slug}] = "${v}" — ожидается «в|во|на Название», без «ё»`);
    bad++;
  }
}

console.log(`Городов в локальном списке: ${cities.size}; записей в PREP: ${prep.size}`);
console.log(`Стран в локальном списке: ${countries.size}; записей в CASES: ${countryCases.size}`);
if (miss.cities.length) {
  console.error(`Города без падежа (${miss.cities.length}): ${miss.cities.join(", ")}`);
  bad += miss.cities.length;
}
if (miss.countries.length) {
  console.error(`Страны без падежей (${miss.countries.length}): ${miss.countries.join(", ")}`);
  bad += miss.countries.length;
}
if (bad) {
  console.error("FAIL");
  process.exit(1);
}
console.log("OK: все города и страны покрыты словарями.");
