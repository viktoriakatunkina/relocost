// Самара (samara) — один российский город, волна 2026-12-01. Каталог перед
// запуском: Самары в БД нет (узкий запрос select=slug по slug like *sama* дал
// только samarkand, 2026-12-01). Запись в lib/city-quality.ts для samara уже
// существовала раньше, в lib/cities-content.ts и lib/city-prepositional.ts —
// добавлена этой волной.
//
// ЦЕНЫ. Источник — Numbeo (curl с User-Agent браузера, без JS):
//   https://www.numbeo.com/cost-of-living/in/Samara?displayCurrency=RUB
// Сверено 2026-12-01, "Last update: 29 November 2026", 324 записи за 12 мес от
// 10 участников (выборка маленькая — цифры ориентировочные). Цены уже в рублях
// (fx = 1). Диапазоны min/max взяты из столбца Range напрямую, не синтезированы.
//
// Формулы для строк, которых нет в таблице Numbeo, — те же, что в предыдущих
// волнах (см. seed-4-new-cities-rostov-...-2026-11-18.mjs и волну 2026-11-17):
//   Стейк = 0,45 x Meal for Two; Коктейль = x1,6 / x1,41 от Imported Beer
//   (ресторанная строка); Музей / Коворкинг / Бокал вина = от диапазона Cinema
//   Ticket (x1,1-1,25 / x1,8-2,3 / x0,6-0,8); Продукты на месяц = корзина из 12
//   позиций по Numbeo-диапазонам + 35%; Электричество = 0,6 x Basic Utilities.
// ОТСТУПЛЕНИЕ от прошлых волн: "Стриминг-подписки" взяты напрямую из Numbeo
// (Netflix Premium, 449 ₽, диапазона у Numbeo нет -> min = max), а не по
// формуле от кино: формула дала бы 360-2100 ₽ при реальной цене 449 ₽.
//
// СТРОКИ БЕЗ ДИАПАЗОНА У NUMBEO (min = max, диапазон НЕ синтезирован):
//   "Вино (бутылка в магазине)" 300 ₽ (Bottle of Wine Mid-Range);
//   "Стриминг" 449 ₽; "Такси 3 км" = Taxi Start 300 + 3 x Taxi 1 km 20 = 360 ₽;
//   "Час ожидания такси" 300 ₽.
//
// АРЕНДА: у Numbeo по Samara строки Rent Per Month пустые ("?") — данных нет
// вообще (проверено и на странице property-investment). Поэтому ВСЕ строки
// аренды — ОЦЕНКА по ориентиру: среднее арифметическое диапазонов (min с min,
// max с max) соответствующих строк уже залитых в БД городов-миллионников того
// же уровня: kazan, yekaterinburg, nizhny-novgorod, rostov-na-donu (узкая
// выборка по city_id и category=rent, 2026-12-01), округление до 500 рублей.
// Строки по районам Самары (Самарский, Ленинский, Железнодорожный,
// Октябрьский, Промышленный, Кировский/Безымянка, Советский) — оценки в
// пределах тех же диапазонов, без отдельного источника. Это нужно
// перепроверить на Циан/Авито перед продвижением страницы.
//
// MEDICINE / "Отопление/газ" / "Аренда авто" / "Трансфер в аэропорт" — у
// Numbeo cost-of-living таких строк нет: оценка по тому же ориентиру (среднее
// kazan, yekaterinburg, nizhny-novgorod, rostov-na-donu по city_id и
// category=health/utilities/transport). Фитнес-клуб (1900-4500) — прямая
// цифра Numbeo.
//
// ВИЗЫ — lib/visa.ts не менялся (российский город). Отзывы НЕ добавляются.
// Блог не трогаем. Склонение "в Самаре" — в каноническом
// lib/city-prepositional.ts.
//
// Запуск (по умолчанию dry-run, в БД ничего не пишется):
//   node scripts/seed-new-city-samara-2026-12-01.mjs --dry-run
//   node scripts/seed-new-city-samara-2026-12-01.mjs --live   (только координатор)
import { createClient } from "@supabase/supabase-js";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { assertCasesCovered, loadCityPrep } from "./lib/cases-coverage.mjs";

const LIVE = process.argv.includes("--live");
const DRY_RUN = !LIVE || process.argv.includes("--dry-run");

const H = os.homedir();
const dot = (n) => fs.readFileSync(path.join(H, ".relocost", n), "utf8").trim();
const sb = createClient(dot("supabase_url"), dot("supabase_service_role_key"), {
  auth: { persistSession: false },
});

const YEAR = 2026;

// Склонение берется из канонического lib/city-prepositional.ts (без копии).
const PREPOSITIONAL = Object.fromEntries(loadCityPrep());

const CITIES = [
  {
    name_ru: "Самара", name_en: "Samara", slug: "samara",
    country_ru: "Россия", country_en: "Russia", country_slug: "russia", flag_emoji: "🇷🇺",
    population: "~1,2 млн — один из крупнейших городов Поволжья, Самарско-Тольяттинская агломерация — более 2 млн",
    climate: "около +6°C ср. (умеренно континентальный, холодная зима и жаркое лето)",
    language: "Русский",
    currency: "Российский рубль, RUB",
    flight_from_moscow: "прямые рейсы, около 2 часов (аэропорт Курумоч)",
    is_foreign: false, difficulty_score: 1, is_popular: false,
    intro_text: "Самара — крупный город на Волге при впадении реки Самары (около 1,2 млн человек), центр Самарской области и один из главных промышленных и научных центров Поволжья. Для граждан РФ переезд полностью внутренний — виза и разрешение на работу не нужны, нужна только регистрация по новому адресу. Город исторически связан с авиационной и ракетно-космической отраслью: здесь выпускаются ракеты-носители «Союз» и авиационные двигатели, работает Самарский университет имени Королева. Рядом находится Тольятти с АвтоВАЗом, а в области развиты нефтепереработка и нефтехимия. Для жизни Самара привлекательна одной из самых протяженных набережных Волги, историческим центром с пешеходной Ленинградской улицей, парками и ценами заметно ниже московских и петербургских. Отдельная достопримечательность — музей «Бункер Сталина», а на другом берегу Волги расположены Жигулевские горы и национальный парк «Самарская Лука». Минусы — холодная зима и жаркое лето, ограниченное метро (одна линия) и загруженные в час пик главные магистрали вдоль Волги. Важно: открытых данных по аренде в Самаре мало, поэтому арендные цены в калькуляторе Relocost — оценка по среднему близких городов (Казань, Екатеринбург, Нижний Новгород, Ростов-на-Дону); перед решением сверяйте с актуальными объявлениями.",
    lat: 53.1959, lng: 50.1002,
  },
];

// Та же granular-разбивка, что и в прошлых волнах: cafe(5), entertainment(5),
// food(15), health(5), rent(база 7 + районы 12-15), transport(7), utilities(5).
const FIXED_ITEMS = {
  cafe: [
    ["Стейк в ресторане среднего класса", true],
    ["Основное блюдо в ресторане", true],
    ["Местное пиво (0.5 л, бар)", true],
    ["Импортное пиво (0.33 л, бар)", true],
    ["Коктейль в баре", true],
  ],
  entertainment: [
    ["Билет в кино", false],
    ["Музей/достопримечательность", true],
    ["Коворкинг (день)", true],
    ["Стриминг-подписки (месяц)", true],
    ["Бокал вина или коктейль в баре", true],
  ],
  food: [
    ["Обед в кафе", false],
    ["Фастфуд (комбо-меню)", false],
    ["Капучино", false],
    ["Продукты на месяц на 1 человека", false],
    ["Бутылка воды (1.5 л)", false],
    ["Молоко (1 л)", false],
    ["Хлеб (свежий, 0.5 кг)", false],
    ["Яйца (12 шт)", false],
    ["Куриное филе (1 кг)", false],
    ["Сыр местный (1 кг)", false],
    ["Картофель (1 кг)", false],
    ["Яблоки (1 кг)", false],
    ["Рис (1 кг)", false],
    ["Вино (бутылка в магазине)", false],
    ["Ужин на двоих в ресторане", false],
  ],
  health: [
    ["Визит к частному врачу", true],
    ["Прием стоматолога", true],
    ["ДМС/медстраховка (месяц)", true],
    ["Лекарства (базовый набор)", true],
    ["Абонемент в фитнес-клуб (мес)", true],
  ],
};

const TRANSPORT_ITEMS = [
  ["Месячный проездной", false],
  ["Разовый билет на транспорт", false],
  ["Такси 3 км", false],
  ["Час ожидания такси", false],
  ["Трансфер в аэропорт", false],
  ["Бензин (1 л)", false],
  ["Аренда авто (месяц)", false],
];

const RENT_BASE = [
  "Комната",
  "Студия в центре",
  "1-комн. квартира в центре",
  "1-комн. квартира на окраине",
  "2-комн. квартира в центре",
  "3-комн. квартира в центре",
  "Дом за городом (3-4 комнаты)",
];

const UTIL_LABELS = [
  "ЖКХ за 1-комн. квартиру",
  "Электричество (месяц)",
  "Отопление/газ (месяц)",
  "Домашний интернет",
  "Мобильная связь (месяц)",
];

// Итоговые цифры. Numbeo-строки — из диапазонов Range; оценки (аренда,
// health, Отопление/газ, Аренда авто, Трансфер в аэропорт) — см. комментарий
// в шапке файла.
const DATA = {
  samara: {
    // Стейк 0,45 x Meal for Two (2600-5000); Основное блюдо = Meal Inexpensive
    // (500-1500); местное пиво 85-250; импортное 120-500; коктейль x1,6/x1,41.
    cafe: [[1170, 2250], [500, 1500], [85, 250], [120, 500], [190, 705]],
    // Кино 200-1000; музей/коворкинг/вино-бар — формулы от кино; стриминг —
    // Netflix 449 (без диапазона).
    entertainment: [[200, 1000], [220, 1250], [360, 2300], [449, 449], [120, 800]],
    // Обед 500-1500; фастфуд 300-450; капучино 99-250; продукты (корзина +35%)
    // 5245-9415; вода 1,5 л 45-50; молоко 84-100; хлеб 26-110; яйца 72-132;
    // курица 320-800; сыр 700-1000; картофель 40-70; яблоки 120-250; рис
    // 90-143; вино 300 (без диапазона); ужин на двоих 2600-5000.
    food: [[500, 1500], [300, 450], [99, 250], [5245, 9415], [45, 50], [84, 100], [26, 110], [72, 132], [320, 800], [700, 1000], [40, 70], [120, 250], [90, 143], [300, 300], [2600, 5000]],
    // ОЦЕНКА по ориентиру kazan/yekaterinburg/nizhny-novgorod/rostov-na-donu;
    // последняя строка (фитнес) — прямая цифра Numbeo 1900-4500.
    health: [[1600, 3600], [2600, 3550], [3300, 4400], [900, 1200], [1900, 4500]],
    // ЖКХ = Basic Utilities 6375-17000; электричество 0,6 x; Отопление/газ —
    // оценка по ориентиру; интернет 500-1360; мобильная 300-599.
    utilitiesPrices: [[6375, 17000], [3825, 10200], [2400, 3300], [500, 1360], [300, 599]],
    // Проездной 1900-2275; разовый 37-40; такси 3 км 360 (без диапазона); час
    // ожидания 300 (без диапазона); трансфер — оценка по ориентиру; бензин
    // 64-110; аренда авто — оценка по ориентиру.
    transport: [[1900, 2275], [37, 40], [360, 360], [300, 300], [1000, 1500], [64, 110], [18000, 25500]],
    // ОЦЕНКА по ориентиру (у Numbeo аренды по Самаре нет).
    rentBase: [[10500, 20000], [25000, 41500], [29500, 53500], [22000, 38500], [42000, 66500], [59500, 81000], [60000, 83000]],
    rentDistrict: [
      ["1-комн. в Самарском районе (исторический центр, Ленинградская ул.)", 38000, 55000],
      ["1-комн. в Ленинском районе (центр, у набережной)", 36000, 54000],
      ["1-комн. в Железнодорожном районе (у вокзала)", 28000, 40000],
      ["1-комн. в Октябрьском районе", 26000, 38000],
      ["1-комн. в Промышленном районе", 24000, 35000],
      ["1-комн. в Кировском районе (Безымянка)", 21000, 31000],
      ["2-комн. в Советском районе", 33000, 48000],
      ["Студия в новостройке (спальные районы)", 22000, 32000],
      ["Коливинг: комната с шерингом", 10500, 16000],
      ["Краткосрочная аренда 1-комн. (посуточно, пересчет на месяц)", 42000, 65000],
      ["Долгосрочная аренда 1-комн. в центре (от 6 мес)", 28000, 45000],
      ["Сервисные апартаменты/апарт-отель (центр)", 38000, 60000],
      ["Апартаменты в новостройке у Волги (премиум)", 45000, 70000],
      ["Дом с участком в пригороде (премиум)", 70000, 110000],
      ["Депозит при заезде (1 месяц аренды)", 25000, 40000],
    ],
  },
};

function rnd5(n) {
  return Math.round(n / 5) * 5;
}

for (const slug of Object.keys(DATA)) {
  DATA[slug].rentDistrict = DATA[slug].rentDistrict.map(([name, min, max]) => [
    name,
    rnd5(min),
    rnd5(max),
  ]);
}

function buildPriceRows(slug, cityId) {
  const d = DATA[slug];
  const rows = [];

  FIXED_ITEMS.cafe.forEach(([name, premium], i) => {
    const [min, max] = d.cafe[i];
    rows.push({ city_id: cityId, category: "cafe", item_name_ru: name, price_min: min, price_max: max, is_premium: premium });
  });
  FIXED_ITEMS.entertainment.forEach(([name, premium], i) => {
    const [min, max] = d.entertainment[i];
    rows.push({ city_id: cityId, category: "entertainment", item_name_ru: name, price_min: min, price_max: max, is_premium: premium });
  });
  FIXED_ITEMS.food.forEach(([name, premium], i) => {
    const [min, max] = d.food[i];
    rows.push({ city_id: cityId, category: "food", item_name_ru: name, price_min: min, price_max: max, is_premium: premium });
  });
  FIXED_ITEMS.health.forEach(([name, premium], i) => {
    const [min, max] = d.health[i];
    rows.push({ city_id: cityId, category: "health", item_name_ru: name, price_min: min, price_max: max, is_premium: premium });
  });
  UTIL_LABELS.forEach((name, i) => {
    const [min, max] = d.utilitiesPrices[i];
    rows.push({ city_id: cityId, category: "utilities", item_name_ru: name, price_min: min, price_max: max, is_premium: false });
  });
  TRANSPORT_ITEMS.forEach(([name, premium], i) => {
    const [min, max] = d.transport[i];
    rows.push({ city_id: cityId, category: "transport", item_name_ru: name, price_min: min, price_max: max, is_premium: premium });
  });
  RENT_BASE.forEach((name, i) => {
    const [min, max] = d.rentBase[i];
    rows.push({ city_id: cityId, category: "rent", item_name_ru: name, price_min: min, price_max: max, is_premium: false });
  });
  d.rentDistrict.forEach(([name, min, max]) => {
    rows.push({ city_id: cityId, category: "rent", item_name_ru: name, price_min: min, price_max: max, is_premium: false });
  });

  return rows;
}

async function run() {
  assertCasesCovered({ citySlugs: CITIES.map((c) => c.slug), countrySlugs: CITIES.map((c) => c.country_slug) });
  console.log(`Seed города Самара стартует... (${new Date().toLocaleString("ru")})${DRY_RUN ? " [DRY RUN]" : ""}\n`);
  let addedCities = 0, addedPrices = 0;

  for (const c of CITIES) {
    const { data: existing } = await sb.from("cities").select("id").eq("slug", c.slug).maybeSingle();
    if (existing) {
      console.log(`  SKIP (уже есть в cities): ${c.slug}`);
      continue;
    }

    const prep = PREPOSITIONAL[c.slug] ?? `в ${c.name_ru}`;
    const seo_title = `Стоимость жизни ${prep} в ${YEAR} году — калькулятор | Relocost`;
    const seo_description = `Сколько стоит жить ${prep}? Аренда, еда, транспорт — реальный бюджет на месяц. Калькулятор, цены, районы, работа.`;

    const row = {
      name_ru: c.name_ru, name_en: c.name_en, slug: c.slug,
      country_ru: c.country_ru, country_en: c.country_en, country_slug: c.country_slug,
      flag_emoji: c.flag_emoji, population: c.population, climate: c.climate,
      language: c.language, currency: c.currency, flight_from_moscow: c.flight_from_moscow,
      is_foreign: c.is_foreign, difficulty_score: c.difficulty_score, is_popular: c.is_popular,
      seo_title, seo_description, intro_text: c.intro_text, lat: c.lat, lng: c.lng,
    };

    const priceRows = buildPriceRows(c.slug, "DRY_RUN_PLACEHOLDER");

    if (DRY_RUN) {
      console.log(`[DRY] ${c.name_ru} (${c.slug}) -> вставка city + ${priceRows.length} price-строк`);
      console.log(`       seo_title: ${seo_title}`);
      addedCities++;
      addedPrices += priceRows.length;
      continue;
    }

    const { data: inserted, error: cityErr } = await sb
      .from("cities").insert(row).select("id").single();
    if (cityErr) { console.error(`  ОШИБКА города ${c.slug}: ${cityErr.message}`); continue; }

    const cityId = inserted.id;
    console.log(`[+] ${c.name_ru} (${c.slug}) -> ${cityId}`);
    addedCities++;

    const realPriceRows = buildPriceRows(c.slug, cityId);
    const { error: pErr } = await sb.from("prices").insert(realPriceRows);
    if (pErr) { console.error(`  ОШИБКА цен ${c.slug}: ${pErr.message}`); }
    else { console.log(`  цены: ${realPriceRows.length} записей`); addedPrices += realPriceRows.length; }
  }

  console.log("\n" + "=".repeat(50));
  console.log(`Городов добавлено: ${addedCities}/1`);
  console.log(`Записей цен добавлено: ${addedPrices}`);
  console.log("=".repeat(50));
}

run();
