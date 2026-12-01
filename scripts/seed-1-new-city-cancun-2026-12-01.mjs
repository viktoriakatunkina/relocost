// 1 новый город в каталог (2026-12-01): Канкун (Мексика), slug cancun.
// Страна mexico уже представлена в каталоге (Мехико, Гвадалахара, Плая-дель-
// Кармен, Тулум, Мерида), это волна УПЛОТНЕНИЯ: Канкун добавляет самый крупный
// город Карибского побережья Мексики (около 890 тыс жителей по переписи 2020
// года) с собственным международным аэропортом, а не небольшой курорт. Перед
// записью скрипт сам проверяет через узкий SELECT по slug, что города в cities
// еще нет.
//
// ПО УМОЛЧАНИЮ СКРИПТ РАБОТАЕТ В РЕЖИМЕ --dry-run. Запись в cities/prices
// выполняется ТОЛЬКО с явным флагом --live (его запускает координатор после
// проверки).
//
// ЦЕНЫ: Numbeo (curl с браузерным User-Agent, desktop-версия страницы
// https://www.numbeo.com/cost-of-living/in/Cancun?displayCurrency=MXN,
// загружена 2026-12-01, на странице пометка "Last update: 29 November 2026").
// Страница отдалась без 429, ОБЕ формы доступны: среднее (priceValue) и честный
// диапазон min/max (barTextLeft/barTextRight) по каждой позиции, поэтому
// диапазон НЕ синтезирован и НЕ калибровался, это реальные min/max Numbeo.
// Курс на дату сверки (open.er-api.com/v6/latest/USD, 2026-12-01 00:02:31 UTC):
// 1 USD = 82,363514 RUB; 1 USD = 19,691669 MXN, значит 1 MXN = 4,18266 RUB.
// Все значения в БД округлены до 5 рублей.
//
// Формулы для производных строк идентичны прошлым волнам (см. seed-5-new-
// cities-bordeaux-boston-utrecht-salzburg-antwerp-2026-11-30.mjs и
// seed-5-new-cities-seattle-rotterdam-tunis-guadalajara-florianopolis-2026-
// 11-18.mjs), все формулы применены отдельно к min и max Numbeo:
//   - "Стейк в ресторане среднего класса" = 0,45x "Meal for Two at a Mid-Range
//     Restaurant" (800-1600 MXN).
//   - "Основное блюдо в ресторане" и "Обед в кафе" = "Meal at an Inexpensive
//     Restaurant" (120-492,07 MXN).
//   - "Местное пиво (0.5 л, бар)" = "Domestic Draft Beer (0.5 Liter)" (30-96,48);
//     "Импортное пиво (0.33 л, бар)" = ресторанная строка "Imported Beer (0.33
//     Liter Bottle)" (60-124,05).
//   - "Коктейль в баре" = x1,6 (min) / x1,41 (max) от импортного пива в баре.
//   - "Музей"/"Коворкинг"/"Стриминг"/"Бокал вина или коктейль" = пропорция от
//     "Cinema Ticket" (120-200 MXN): x1,1-1,25 / x1,8-2,3 / x1,8-2,1 / x0,6-0,8.
//     Прямая строка Numbeo "Netflix Premium" (369 MXN, диапазона нет) не
//     используется, чтобы сохранить единую с прошлыми волнами формулу.
//   - "Продукты на месяц на 1 человека" = корзина из 12 позиций Numbeo по
//     СРЕДНИМ ценам (хлеб x4 + молоко x8 + яйца x2 + рис x3 + курица x3 + сыр
//     x0,5 + картофель x3 + яблоки x2 + бананы x2 + помидоры x2 + лук x1 + вода
//     1,5 л x8) x1,35 на неучтенные позиции = ~2 414 MXN; диапазон x0,68 / x1,55
//     (эмпирическая пропорция прошлых волн, не выдумана заново).
//   - "Электричество (месяц)" = 0,6x "Basic Utilities for 85 m2 Apartment"
//     (1740-3200 MXN); "ЖКХ за 1-комн. квартиру" = та же строка напрямую.
//   - "Домашний интернет" = "Broadband Internet" (376,25-700), "Мобильная связь"
//     = "Mobile Phone Plan" (200-600), "Абонемент в фитнес-клуб" = "Monthly
//     Fitness Club Membership" (500-1000), все напрямую.
//   - "Такси 3 км" = Taxi Start + 3 x Taxi 1 km из min и max отдельно (50+3x50 /
//     100+3x60). "Трансфер в аэропорт" = Taxi Start + 20 x Taxi 1 km: аэропорт
//     Канкуна находится примерно в 20 км от Зоны отелей, где живет и
//     останавливается большинство приезжих. ОГОВОРКА: в самом аэропорту такси
//     обычно работает по зональным тарифам, а не по счетчику, поэтому строка
//     это порядок величины по тарифам Numbeo, не прайс аэропортовых такси.
//   - "Месячный проездной", "Разовый билет", "Час ожидания такси", "Бензин (1 л)"
//     напрямую по Numbeo.
//
// Health (визит к частному врачу, стоматолог, ДМС, лекарства), "Отопление/газ"
// и "Аренда авто": у Numbeo таких строк нет. Оценка как ПОРЯДОК ВЕЛИЧИНЫ по
// уже залитым в БД городам Мексики (узкая выборка по city_id и item_name_ru
// 2026-12-01): берется среднее арифметическое min и max двух ориентиров:
//   - playa-del-carmen (то же Карибское побережье, тот же курортный уровень цен):
//     визит 3000-6000, стоматолог 4600-6250, ДМС 5750-7750, лекарства 1550-2050,
//     аренда авто 28500-38000, отопление/газ 2200-3000;
//   - guadalajara (новый расширенный прайс-шаблон): визит 2235-4465, стоматолог
//     2680-8040, ДМС 6700-15630, лекарства 1340-3125, аренда авто 25500-34000,
//     отопление/газ 2200-3000.
//   Итог для Канкуна: визит 2620-5230, стоматолог 3640-7145, ДМС 6225-11690,
//   лекарства 1445-2590, аренда авто 27000-36000, отопление/газ 2200-3000
//   (одинаково у обоих ориентиров). В жарком Канкуне отопления нет, строка
//   отражает бытовой газ/водонагрев и оставлена ради структурной единообразности
//   прайса.
//
// RENT, базовые 7 строк по формулам прошлых волн от 4 прямых цифр Numbeo
// (1BR центр 9000-33100 MXN, 1BR окраина 6000-25000, 3BR центр 25000-49600,
// 3BR окраина 16000-37600): "Комната" = 32 процента от min / 40 процентов от max
// 1BR-окраины; "Студия в центре" = 75 / 80 процентов от 1BR-центра; "2-комн. в
// центре" = среднее между 1BR-центром и 3BR-центром; "Дом за городом" = 3BR-
// окраина x1,1 / x1,3. ВАЖНО: диапазоны аренды у Numbeo очень широкие (выбросы
// объявлений), поэтому и строки в БД широкие, это честные min/max, а не
// усредненный коридор.
//
// RENT, районные строки (12 штук) Numbeo НЕ дает: это ОЦЕНКА как доля от
// средних значений Numbeo того же города (1BR в центре в среднем 16 309,76 MXN,
// 1BR вне центра 13 194,29 MXN, 3BR в центре 32 525 MXN), множители:
//   Зона отелей x1,15-2,0; Пуэрто-Канкун x1,25-2,0; Малекон-Таджамар x1,0-1,6;
//   центр x0,6-1,0; Супермансаны x0,75-1,2; Альфредо-В.-Бонфиль x0,4-0,8;
//   студия на окраине x0,4-0,7; годовой договор x0,8-1,3; краткосрочная аренда
//   x1,4-2,2; комната в шеринге x0,45-0,75 от 1BR вне центра; дом в Плая-Мухерес
//   x1,2-2,3 от 3BR в центре; депозит = от min 1BR-центра до 2x среднего 1BR-
//   центра. Множители выбраны по порядку величины и общему знанию района
//   (курортная зона дороже центра, окраина дешевле), НЕ по реальным объявлениям.
//   Практика депозита (1 месяц + гарант, aval) повторена по прецеденту
//   guadalajara, отдельного источника по Канкуну нет.
//
// is_premium: cafe true; entertainment true кроме "Билет в кино"; food false;
// health true; rent/transport/utilities false, как в остальных городах с
// расширенным прайсом.
//
// ВИЗЫ: lib/visa.ts НЕ получил нового кода страны, mexico там уже была. По
// официальной странице INM (gob.mx/inm/.../sistema-de-autorizacion-electronica-
// sae, сверено 2026-12-01) россиянам при прилете самолетом нужно
// электронное разрешение SAE, виза не нужна; по суше и морю нужна виза; срок
// пребывания до 180 дней. В visa.ts обновлены комментарий и дата сверки.
//
// Отзывы: раздел reviews НЕ добавляется (решение прошлых волн).
// Блог: не трогаем.
//
// Фото: отдельный скрипт fill-photos-1new-city-cancun-2026-12-01.mjs
// (не запускается этим сидом; запускает координатор после --live).
//
// Запуск:
//   node scripts/seed-1-new-city-cancun-2026-12-01.mjs --dry-run
//   node scripts/seed-1-new-city-cancun-2026-12-01.mjs --live
import { createClient } from "@supabase/supabase-js";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { assertCasesCovered } from "./lib/cases-coverage.mjs";

const LIVE = process.argv.includes("--live");
const DRY_RUN = !LIVE;

const H = os.homedir();
const dot = (n) => fs.readFileSync(path.join(H, ".relocost", n), "utf8").trim();
const sb = createClient(dot("supabase_url"), dot("supabase_service_role_key"), {
  auth: { persistSession: false },
});

const YEAR = 2026;

const PREPOSITIONAL = {
  cancun: "в Канкуне",
};

const CITIES = [
  {
    name_ru: "Канкун", name_en: "Cancun", slug: "cancun",
    country_ru: "Мексика", country_en: "Mexico", country_slug: "mexico", flag_emoji: "🇲🇽",
    population: "~890 тыс (городская черта, перепись 2020) — крупнейший город штата Кинтана-Роо, агломерация — около 1 млн",
    climate: "+27°C ср. (тропический, влажный сезон с конца августа по ноябрь, сезон ураганов июнь-ноябрь)",
    language: "Испанский; в туристической зоне широко распространен английский",
    currency: "Мексиканское песо, MXN",
    flight_from_moscow: "прямых рейсов нет, обычно от 16 часов с одной-двумя пересадками (например через Стамбул)",
    is_foreign: true, difficulty_score: 3, is_popular: false,
    intro_text: "Канкун — крупнейший город штата Кинтана-Роо на карибском побережье полуострова Юкатан (около 890 тыс человек по переписи 2020 года, агломерация — около 1 млн). Город построен как государственный туристический проект с 1970-х годов и сегодня остается одним из самых известных курортов Мексики. Главная зона для туристов — узкая полоса суши между Карибским морем и лагуной Ничупте вдоль бульвара Кукулькан, так называемая Зона отелей. Для россиян мексиканская виза не нужна: при прилете самолетом достаточно электронного разрешения SAE, оформляемого онлайн до вылета, и можно находиться в стране до 180 дней (источник: gob.mx/inm, сверено 2026-12-01). Прямых рейсов из России нет. Международный аэропорт Канкуна — второй по загруженности в Мексике, а автобусы ADO и поезд Tren Maya связывают город с Плая-дель-Кармен, Тулумом и Меридой. Остров Исла-Мухерес доступен на пароме, а до Чичен-Ицы около трех часов езды. Минусы — сезон ураганов с июня по ноябрь, скопления саргассума на пляжах летом, высокие цены в Зоне отелей и обязательный для иностранных туристов сбор VisiTAX в штате Кинтана-Роо. Важно: районные цены на аренду, медицина и аренда авто в калькуляторе Relocost — оценка по средним данным Numbeo и близким городам Мексики; перед решением сверяйте с актуальными объявлениями.",
    lat: 21.1619, lng: -86.8515,
  },
];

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

// Значения в рублях по курсу 2026-12-01 (1 MXN = 4,18266 RUB), округление до 5.
// Расчет из реальных min/max Numbeo, см. комментарий выше. Порядок строк
// совпадает с FIXED_ITEMS / UTIL_LABELS / TRANSPORT_ITEMS / RENT_BASE.
const DATA = {
  cancun: {
    cafe: [[1505, 3010], [500, 2060], [125, 405], [250, 520], [400, 730]],
    entertainment: [[500, 835], [550, 1045], [905, 1925], [905, 1755], [300, 670]],
    food: [[500, 2060], [670, 980], [250, 410], [6865, 15655], [85, 125], [105, 155], [180, 360], [120, 290], [420, 1815], [335, 1270], [90, 190], [165, 360], [105, 365], [500, 1235], [3345, 6690]],
    health: [[2620, 5230], [3640, 7145], [6225, 11690], [1445, 2590], [2090, 4185]],
    utilitiesPrices: [[7280, 13385], [4365, 8030], [2200, 3000], [1575, 2930], [835, 2510]],
    transport: [[2090, 6025], [50, 65], [835, 1170], [420, 1675], [4390, 5435], [105, 120], [27000, 36000]],
    rentBase: [[8030, 41825], [28235, 110755], [37645, 138445], [25095, 104565], [71105, 172955], [104565, 207460], [73615, 204450]],
    rentDistrict: [
      ["1-комн. в Зоне отелей (Zona Hotelera)", 78450, 136435],
      ["1-комн. в Пуэрто-Канкун (марина, премиум)", 85275, 136435],
      ["1-комн. в Малекон-Таджамар (новые ЖК у лагуны)", 68220, 109150],
      ["1-комн. в центре (Downtown, Centro)", 40930, 68220],
      ["1-комн. в Супермансанах (жилые кварталы у центра)", 51165, 81860],
      ["1-комн. в Альфредо-В.-Бонфиль (юго-запад, доступнее)", 27285, 54575],
      ["Студия на материковой окраине (доступнее)", 27285, 47755],
      ["Долгосрочная аренда 1-комн. (годовой договор)", 54575, 88685],
      ["Краткосрочная аренда/сервисные апартаменты помесячно (высокий сезон)", 95505, 150080],
      ["Депозит при заезде (1 месяц + гарант/aval)", 37645, 136435],
      ["Комната в шеринге или коливинге", 24835, 41390],
      ["Дом в Плая-Мухерес (премиум, север)", 163250, 312895],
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

function sanityCheck(rows, slug) {
  const problems = [];
  for (const r of rows) {
    if (!Number.isFinite(r.price_min) || !Number.isFinite(r.price_max)) problems.push(`${r.item_name_ru}: не число`);
    else if (r.price_min <= 0 || r.price_max < r.price_min) problems.push(`${r.item_name_ru}: ${r.price_min}-${r.price_max}`);
  }
  if (problems.length) {
    console.error(`ПРОВЕРКА ЦЕН ${slug} ПРОВАЛЕНА:\n  ` + problems.join("\n  "));
    process.exit(1);
  }
}

async function run() {
  // SEO-аудит 2026-11-30, R-01: без записи в lib/city-prepositional.ts (PREP) и
  // lib/country-prepositional.ts (CASES) сайт покажет именительный падеж.
  // Проверяем ДО любой записи в БД.
  assertCasesCovered({
    citySlugs: CITIES.map((c) => c.slug),
    countrySlugs: CITIES.map((c) => c.country_slug),
  });

  console.log(`Seed 1 нового города (Канкун) стартует... (${new Date().toLocaleString("ru")})${DRY_RUN ? " [DRY RUN]" : " [LIVE]"}\n`);

  let addedCities = 0, addedPrices = 0, skipped = 0;

  for (const c of CITIES) {
    const checkRows = buildPriceRows(c.slug, "DRY_RUN_PLACEHOLDER");
    sanityCheck(checkRows, c.slug);

    const { data: existing, error: exErr } = await sb.from("cities").select("id").eq("slug", c.slug).maybeSingle();
    if (exErr) {
      console.error(`  ОШИБКА проверки существования ${c.slug}: ${exErr.message}`);
      process.exit(1);
    }
    if (existing) {
      console.log(`  SKIP (уже есть в cities): ${c.slug}`);
      skipped++;
      continue;
    }

    const prep = PREPOSITIONAL[c.slug] ?? `в ${c.name_ru}`;
    const seo_title = `Стоимость жизни ${prep} в ${YEAR} году — калькулятор | Relocost`;
    const seo_description = `Сколько стоит жить ${prep}? Аренда, еда, транспорт — реальный бюджет на месяц. Калькулятор, цены, визы, работа.`;

    const row = {
      name_ru: c.name_ru, name_en: c.name_en, slug: c.slug,
      country_ru: c.country_ru, country_en: c.country_en, country_slug: c.country_slug,
      flag_emoji: c.flag_emoji, population: c.population, climate: c.climate,
      language: c.language, currency: c.currency, flight_from_moscow: c.flight_from_moscow,
      is_foreign: c.is_foreign, difficulty_score: c.difficulty_score, is_popular: c.is_popular,
      seo_title, seo_description, intro_text: c.intro_text, lat: c.lat, lng: c.lng,
    };

    if (DRY_RUN) {
      const byCat = {};
      for (const r of checkRows) byCat[r.category] = (byCat[r.category] ?? 0) + 1;
      console.log(`[DRY] ${c.name_ru} (${c.slug}) -> вставка city + ${checkRows.length} price-строк`);
      console.log(`       по категориям: ${JSON.stringify(byCat)}`);
      console.log(`       seo_title: ${seo_title}`);
      console.log(`       seo_description: ${seo_description}`);
      addedCities++;
      addedPrices += checkRows.length;
      continue;
    }

    const { data: inserted, error: cityErr } = await sb
      .from("cities").insert(row).select("id").single();
    if (cityErr) {
      console.error(`  ОШИБКА города ${c.slug}: ${cityErr.message}`);
      process.exit(1);
    }

    const cityId = inserted.id;
    console.log(`[+] ${c.name_ru} (${c.slug}) -> ${cityId}`);
    addedCities++;

    const realPriceRows = buildPriceRows(c.slug, cityId);
    const { error: pErr } = await sb.from("prices").insert(realPriceRows);
    if (pErr) { console.error(`  ОШИБКА цен ${c.slug}: ${pErr.message}`); process.exit(1); }
    console.log(`  цены: ${realPriceRows.length} записей`);
    addedPrices += realPriceRows.length;
  }

  console.log("\n" + "=".repeat(50));
  console.log(`Городов добавлено: ${addedCities}/1 (пропущено: ${skipped})`);
  console.log(`Записей цен ${DRY_RUN ? "к добавлению" : "добавлено"}: ${addedPrices}`);
  console.log("=".repeat(50));
}

run();
