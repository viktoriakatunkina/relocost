// Точечный аудит-фикс ценовых аномалий (см. бэкап ~/.relocost/backups/*_20261116195553.json):
//   ГРУППА A — "забыли сконвертировать в рубли" (dublin, lyon, melbourne, lima):
//     обобщённые позиции (Аренда.../Коммунальные/Кофе/Бизнес-ланч/Такси/Бензин/
//     Кино/Ресторан на двоих/Фитнес-клуб/Интернет) хранились в местной валюте
//     (EUR/AUD/PEN), а не в рублях — подтверждено сверкой с соседними детальными
//     позициями того же города (районные варианты аренды) и с корректно
//     сконвертированными европейскими городами-аналогами (paris/london/rome/
//     berlin/amsterdam/vienna/madrid), которые используют те же формулировки
//     позиций и образуют гладкий ценовой континуум.
//   ГРУППА B — copy-paste дубль "Разовый билет на транспорт" = 1-2 ₽ у 4 городов
//     (colombo/samarkand/aktau/bukhara), подтверждено WebSearch по реальным
//     тарифам (LKR/UZS/KZT → RUB по курсу ЦБ).
//   ГРУППА C (подтверждённые) — la-paz и kigali: "Основное блюдо в ресторане"
//     было буквально продублировано из "Обед в кафе" (идентичные price_min/
//     price_max), что ломает паттерн, по которому во всех городах с такой же
//     схемой категорий "Основное блюдо в ресторане" заметно дороже "Обед в
//     кафе" — исправлено по реальным ценам (RWF/BOB → RUB). havana: "Бокал
//     вина или коктейль в баре" (entertainment) было в 3.7 раза дешевле
//     "Коктейль в баре" (cafe) той же Гаваны, хотя во всех городах с этой
//     схемой категорий эти два пункта практически равны — выровнено по
//     внутреннему аналогу.
//
// Курсы (курс ЦБ РФ на 17.11.2026 + кросс-курсы через USD):
//   EUR 91.1948, AUD 55.7714, USD 82.5143, PEN≈24.1949, LKR≈0.2481,
//   UZS≈0.0069234, KZT≈0.18572 (CBR), RWF≈0.05581, BOB≈7.054.
//
// Запуск: node fix-price-anomalies.mjs            (dry-run, печатает диффы)
//         node fix-price-anomalies.mjs --apply     (бэкап затронутых строк + запись)
import { createClient } from "@supabase/supabase-js";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const APPLY = process.argv.includes("--apply");
const HOME = os.homedir();
const SB_URL = fs.readFileSync(path.join(HOME, ".relocost/supabase_url"), "utf8").trim();
const SB_KEY = fs.readFileSync(path.join(HOME, ".relocost/supabase_service_role_key"), "utf8").trim();
const sb = createClient(SB_URL, SB_KEY);

// [slug, category, item_name_ru, new_min, new_max, note]
const FIXES = [
  // === ГРУППА A: dublin (EUR, не сконвертировано) ===
  ["dublin", "rent", "Аренда 1-комн. в центре", 201000, 292000, "EUR 2200-3200 × 91.1948"],
  ["dublin", "rent", "Аренда 2-комн. в центре", 292000, 456000, "EUR 3200-5000 × 91.1948"],
  ["dublin", "rent", "Аренда комнаты", 91000, 164000, "EUR 1000-1800 × 91.1948"],
  ["dublin", "utilities", "Коммунальные услуги", 14000, 26000, "EUR 150-280 × 91.1948"],
  ["dublin", "cafe", "Кофе", 270, 550, "EUR 3-6 × 91.1948"],
  ["dublin", "food", "Бизнес-ланч", 1500, 2600, "EUR 16-28 × 91.1948"],
  ["dublin", "transport", "Такси 5 км", 1300, 2000, "EUR 14-22 × 91.1948"],
  ["dublin", "transport", "Бензин 1 л", 180, 185, "EUR ~1.97-1.98 (AA/EU Oil Bulletin, нояб.2026) × 91.1948"],
  ["dublin", "entertainment", "Кино", 1200, 1600, "EUR 13-18 × 91.1948"],
  ["dublin", "entertainment", "Ресторан на двоих", 7300, 16000, "EUR 80-180 × 91.1948"],
  ["dublin", "sports", "Фитнес-клуб/мес", 5000, 10000, "EUR 55-110 × 91.1948"],
  ["dublin", "communication", "Интернет 100 Мбит/с", 3200, 5900, "EUR 35-65 × 91.1948"],

  // === ГРУППА A: lyon (EUR, не сконвертировано) ===
  ["lyon", "rent", "Аренда 1-комн. в центре", 82000, 128000, "EUR 900-1400 × 91.1948 (совпадает с районными 85-130к)"],
  ["lyon", "rent", "Аренда 2-комн. в центре", 128000, 201000, "EUR 1400-2200 × 91.1948"],
  ["lyon", "rent", "Аренда комнаты", 41000, 68000, "EUR 450-750 × 91.1948"],
  ["lyon", "utilities", "Коммунальные услуги", 9100, 18000, "EUR 100-200 × 91.1948"],
  ["lyon", "cafe", "Кофе", 180, 360, "EUR 2-4 × 91.1948"],
  ["lyon", "food", "Бизнес-ланч", 1300, 2000, "EUR 14-22 × 91.1948"],
  ["lyon", "transport", "Такси 5 км", 1100, 1800, "EUR 12-20 × 91.1948"],
  ["lyon", "transport", "Бензин 1 л", 170, 190, "EUR ~1.85-2.05 (Selectra/AFP, нояб.2026, факт. выше сырых 1-2 EUR) × 91.1948"],
  ["lyon", "entertainment", "Кино", 820, 1300, "EUR 9-14 × 91.1948"],
  ["lyon", "entertainment", "Ресторан на двоих", 5500, 13000, "EUR 60-140 × 91.1948"],
  ["lyon", "sports", "Фитнес-клуб/мес", 3200, 6800, "EUR 35-75 × 91.1948"],
  ["lyon", "communication", "Интернет 100 Мбит/с", 2300, 4100, "EUR 25-45 × 91.1948"],

  // === ГРУППА A: melbourne (AUD, не сконвертировано) ===
  ["melbourne", "rent", "Аренда 1-комн. в центре", 134000, 195000, "AUD 2400-3500 × 55.7714 (совпадает с CBD 140-175к)"],
  ["melbourne", "rent", "Аренда 2-комн. в центре", 195000, 290000, "AUD 3500-5200 × 55.7714"],
  ["melbourne", "rent", "Аренда комнаты", 50000, 84000, "AUD 900-1500 × 55.7714"],
  ["melbourne", "utilities", "Коммунальные услуги", 8400, 16000, "AUD 150-280 × 55.7714"],
  ["melbourne", "cafe", "Кофе", 220, 390, "AUD 4-7 × 55.7714"],
  ["melbourne", "food", "Бизнес-ланч", 1000, 1800, "AUD 18-32 × 55.7714"],
  ["melbourne", "transport", "Такси 5 км", 780, 1300, "AUD 14-24 × 55.7714"],
  ["melbourne", "transport", "Бензин 1 л", 105, 115, "AUD ~1.9-2.0 (fuelradar/ACCC, нояб.2026) × 55.7714"],
  ["melbourne", "entertainment", "Кино", 1000, 1400, "AUD 18-25 × 55.7714"],
  ["melbourne", "entertainment", "Ресторан на двоих", 5000, 11000, "AUD 90-200 × 55.7714"],
  ["melbourne", "sports", "Фитнес-клуб/мес", 3100, 6100, "AUD 55-110 × 55.7714"],
  ["melbourne", "communication", "Интернет 100 Мбит/с", 3300, 5600, "AUD 60-100 × 55.7714"],

  // === ГРУППА A: lima (PEN, не сконвертировано) ===
  ["lima", "rent", "Аренда 1-комн. в центре", 60000, 97000, "PEN 2500-4000 × 24.1949 (совпадает с Мирафлорес/Сан-Исидро)"],
  ["lima", "rent", "Аренда 2-комн. в центре", 85000, 145000, "PEN 3500-6000 × 24.1949"],
  ["lima", "rent", "Аренда комнаты", 19000, 36000, "PEN 800-1500 × 24.1949"],
  ["lima", "utilities", "Коммунальные услуги", 4800, 9700, "PEN 200-400 × 24.1949"],
  ["lima", "cafe", "Кофе", 190, 360, "PEN 8-15 × 24.1949"],
  ["lima", "food", "Бизнес-ланч", 600, 1200, "PEN 25-50 × 24.1949"],
  ["lima", "transport", "Такси 5 км (InDriver/Cabify)", 240, 480, "PEN 10-20 × 24.1949"],
  ["lima", "transport", "Бензин 1 л", 125, 140, "PEN ~5.3-5.5/л (Expatistan/GlobalPetrolPrices, 2026) — сырые 15-18 были ценой за ГАЛЛОН, не за литр"],
  ["lima", "entertainment", "Кино", 480, 850, "PEN 20-35 × 24.1949"],
  ["lima", "entertainment", "Ресторан на двоих (перуанская кухня)", 2400, 7300, "PEN 100-300 × 24.1949"],
  ["lima", "sports", "Фитнес-клуб/мес", 2400, 6000, "PEN 100-250 × 24.1949"],
  ["lima", "communication", "Интернет 100 Мбит/с", 2400, 4400, "PEN 100-180 × 24.1949"],

  // === ГРУППА B: copy-paste дубль "Разовый билет на транспорт" = 1-2 ₽ ===
  ["colombo", "transport", "Разовый билет на транспорт", 10, 20, "LKR мин.тариф 34-70 (Ada Derana/Hiru News, июл.2026) × 0.2481"],
  ["samarkand", "transport", "Разовый билет на транспорт", 15, 20, "UZS 2000-3000 (travelto.ru/anhor.uz, 2026) × 0.0069234"],
  ["aktau", "transport", "Разовый билет на транспорт", 15, 30, "KZT 70 (QR/карта) - 150 (наличные) (inform.kz/lada.kz, 2026) × 0.18572"],
  ["bukhara", "transport", "Разовый билет на транспорт", 15, 20, "UZS 2000 (электронно) - 3000 (наличные) (Минтранс РУз, 26.01.2026) × 0.0069234"],

  // === ГРУППА C (подтверждённые): copy-paste "Основное блюдо" = "Обед в кафе" ===
  ["la-paz", "cafe", "Основное блюдо в ресторане", 280, 500, "BOB 40-70 (Rough Guides, мид-рейндж ресторан) × 7.054, было дублем 'Обед в кафе'"],
  ["kigali", "cafe", "Основное блюдо в ресторане", 550, 1150, "RWF 10000-20000 (Travel With Hello, мид-рейндж ресторан) × 0.05581, было дублем 'Обед в кафе'"],

  // === ГРУППА C (подтверждённые): внутренняя рассинхронизация havana ===
  ["havana", "entertainment", "Бокал вина или коктейль в баре", 130, 255, "выровнено на cafe|'Коктейль в баре' той же Гаваны (130-255) — паттерн 'эти два пункта ≈ равны' подтверждён на 6 городах той же схемы категорий"],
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

// Узкая точечная выборка затронутых строк (НЕ select * по всей таблице).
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
  console.log("=== НЕ НАЙДЕНО (пропущено, не трогаем) ===");
  for (const [slug, category, item] of notFound) console.log(" ", slug, "|", category, "|", item);
}

console.log("\n=== ДИФФ (найдено", matched.length, "из", FIXES.length, ") ===");
for (const m of matched) {
  console.log(
    `  ${m.slug.padEnd(11)} ${m.row.category.padEnd(13)} ${m.row.item_name_ru.padEnd(42)} ${String(m.row.price_min).padStart(7)}-${String(m.row.price_max).padEnd(7)} -> ${String(m.newMin).padStart(7)}-${m.newMax}  [${m.note}]`
  );
}

if (!APPLY) {
  console.log("\n(dry-run, ничего не записано; для применения — флаг --apply)");
  process.exit(0);
}

// Точечный бэкап ИМЕННО затронутых строк (до записи), отдельно от общего снапшота.
const backupPath = path.join(HOME, ".relocost/backups", `prices_touched_rows_${Date.now()}.json`);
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

// Финальная точечная проверка (по тем же city_id+category, не select * по всей таблице).
console.log("\n=== ПРОВЕРКА ПОСЛЕ ЗАПИСИ ===");
for (const m of matched) {
  const { data, error } = await sb
    .from("prices")
    .select("price_min, price_max, updated_at")
    .eq("id", m.row.id)
    .single();
  if (error) { console.error("ошибка проверки:", m.slug, error); continue; }
  const ok = data.price_min === m.newMin && data.price_max === m.newMax;
  console.log(`  ${m.slug.padEnd(11)} ${m.row.item_name_ru.padEnd(42)} ${data.price_min}-${data.price_max} ${ok ? "OK" : "!! MISMATCH"}`);
}
