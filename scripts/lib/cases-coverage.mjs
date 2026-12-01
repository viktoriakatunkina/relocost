// Проверка покрытия падежных словарей (SEO-аудит 2026-11-30, R-01).
//
// Зачем: lib/city-prepositional.ts (PREP) и lib/country-prepositional.ts
// (CASES) заполняются руками. Если новый город/страна добавлен в БД без записи
// в словаре, cityIn()/countryIn() молча отдают именительный падеж, и на сайте
// появляются «Цены в Пула», «Переезд в Танзания» (на момент аудита 45 городов
// и 8 стран были без записи). Хелпер читает словари как текст — без TS-сборки и
// без сети — и нужен двум потребителям: scripts/check-cases.mjs и скриптам
// посева новых городов (вызывать assertCasesCovered ДО записи в БД).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");

function between(text, startRe, label) {
  const m = startRe.exec(text);
  if (!m) throw new Error(`cases-coverage: не найден блок ${label}`);
  const from = m.index + m[0].length;
  const end = text.indexOf("\n};", from);
  if (end < 0) throw new Error(`cases-coverage: не закрыт блок ${label}`);
  return text.slice(from, end);
}

/** Слаги и значения из PREP в lib/city-prepositional.ts. */
export function loadCityPrep(root = ROOT) {
  const text = fs.readFileSync(path.join(root, "lib/city-prepositional.ts"), "utf8");
  const block = between(text, /const PREP: Record<string, string> = \{/, "PREP");
  const out = new Map();
  for (const m of block.matchAll(/^\s*"?([a-z0-9-]+)"?:\s*"([^"]*)"/gm)) out.set(m[1], m[2]);
  return out;
}

/** Слаги из CASES в lib/country-prepositional.ts. */
export function loadCountryCases(root = ROOT) {
  const text = fs.readFileSync(path.join(root, "lib/country-prepositional.ts"), "utf8");
  const block = between(text, /const CASES: Record<string, CountryCase> = \{/, "CASES");
  const out = new Set();
  for (const m of block.matchAll(/^ {2}"?([a-z0-9-]+)"?:\s*\{/gm)) out.add(m[1]);
  return out;
}

/** Слаги, которых нет в словарях. */
export function missingCases({ citySlugs = [], countrySlugs = [] }, root = ROOT) {
  const prep = loadCityPrep(root);
  const countries = loadCountryCases(root);
  return {
    cities: [...new Set(citySlugs)].filter((s) => !prep.has(s)).sort(),
    countries: [...new Set(countrySlugs)].filter((s) => !countries.has(s)).sort(),
  };
}

/**
 * Для скриптов посева: прерывает запуск, если у нового города/страны нет записи
 * в словаре. Вызывать до первой записи в БД. Пример:
 *   assertCasesCovered({ citySlugs: CITIES.map(c => c.slug),
 *                        countrySlugs: CITIES.map(c => c.country_slug) });
 * Чтобы осознанно пропустить (не рекомендуется) — переменная CASES_CHECK=skip.
 */
export function assertCasesCovered(input, root = ROOT) {
  if (process.env.CASES_CHECK === "skip") return;
  const miss = missingCases(input, root);
  if (miss.cities.length === 0 && miss.countries.length === 0) return;
  console.error("ПРОВЕРКА ПАДЕЖЕЙ ПРОВАЛЕНА (SEO-аудит R-01): нет записи в словаре.");
  if (miss.cities.length) {
    console.error(`  города (lib/city-prepositional.ts, PREP): ${miss.cities.join(", ")}`);
    console.error('  добавьте строку вида:  slug: "в Названии"  (острова/территории — "на ...")');
  }
  if (miss.countries.length) {
    console.error(`  страны (lib/country-prepositional.ts, CASES): ${miss.countries.join(", ")}`);
    console.error("  добавьте prepositional/accusative/genitive (и prep: \"на\" для островов)");
  }
  console.error("Без записи сайт покажет именительный падеж: «Цены в Пула».");
  process.exit(1);
}
