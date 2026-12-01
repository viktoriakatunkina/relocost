// Падежи стран для заголовков и SEO-текстов.
//
// Зачем: шаблоны вида «Переезд в {country}» и «Какой климат в {country}?»
// подставляли ИМЕНИТЕЛЬНЫЙ падеж из справочника названий — на выходе было
// «Переезд в Грузия», «Какой климат в Германия?» на всех 80 страницах стран
// (аудит 2026-09-07). Аналог для городов — lib/city-prepositional.ts.
//
// Полной морфологии здесь сознательно нет: таблица на 80 слагов дешевле и
// предсказуемее любой библиотеки склонений. Формы хранятся БЕЗ предлога,
// предлог подставляют хелперы ниже — «в»/«во»/«на» зависят от страны
// (на Кипре, на Мальте, во Франции), и в разных шаблонах нужны разные
// предлоги («в Грузию», но «про Грузию»).
type CountryCase = {
  /** Предложный: «в Грузии», «на Кипре». */
  prepositional: string;
  /** Винительный: «переезд в Грузию», «на Кипр». */
  accusative: string;
  /** Родительный: «города Грузии», «стоимость жизни Кипра». */
  genitive: string;
  /** Предлог направления/места: «в» (умолчание), «во» или «на». */
  prep?: "во" | "на";
};

const CASES: Record<string, CountryCase> = {
  albania: { prepositional: "Албании", accusative: "Албанию", genitive: "Албании" },
  argentina: { prepositional: "Аргентине", accusative: "Аргентину", genitive: "Аргентины" },
  armenia: { prepositional: "Армении", accusative: "Армению", genitive: "Армении" },
  australia: { prepositional: "Австралии", accusative: "Австралию", genitive: "Австралии" },
  austria: { prepositional: "Австрии", accusative: "Австрию", genitive: "Австрии" },
  azerbaijan: { prepositional: "Азербайджане", accusative: "Азербайджан", genitive: "Азербайджана" },
  bahrain: { prepositional: "Бахрейне", accusative: "Бахрейн", genitive: "Бахрейна" },
  belarus: { prepositional: "Беларуси", accusative: "Беларусь", genitive: "Беларуси" },
  belgium: { prepositional: "Бельгии", accusative: "Бельгию", genitive: "Бельгии" },
  // 2026-10-19: Белиз, Сальвадор — 2 новых страны этой волны (Белиз-Сити,
  // Сан-Сальвадор), см. lib/visa.ts этой волны.
  belize: { prepositional: "Белизе", accusative: "Белиз", genitive: "Белиза" },
  // 2026-10-19: Панама, Боливия, Новая Зеландия не были в справочнике, хотя
  // уже несколько волн (Эквадор, Доминиканская Республика, Босния и
  // Герцеговина, Парагвай, Маврикий, Монголия, Танзания) добавляли страны в
  // cities без параллельного добавления сюда — известный пробел, возникший
  // не в этой волне. Добавлены только 3 новых страны этой волны, остальной
  // пробел — вне скоупа этой задачи.
  bolivia: { prepositional: "Боливии", accusative: "Боливию", genitive: "Боливии" },
  brazil: { prepositional: "Бразилии", accusative: "Бразилию", genitive: "Бразилии" },
  bulgaria: { prepositional: "Болгарии", accusative: "Болгарию", genitive: "Болгарии" },
  cambodia: { prepositional: "Камбодже", accusative: "Камбоджу", genitive: "Камбоджи" },
  canada: { prepositional: "Канаде", accusative: "Канаду", genitive: "Канады" },
  chile: { prepositional: "Чили", accusative: "Чили", genitive: "Чили" },
  china: { prepositional: "Китае", accusative: "Китай", genitive: "Китая" },
  colombia: { prepositional: "Колумбии", accusative: "Колумбию", genitive: "Колумбии" },
  // 2026-10-19: Коста-Рика, Саудовская Аравия, Руанда, Фиджи, Сенегал — те
  // же 5 новых стран, что в lib/visa.ts этой волны (та же известная
  // причина — предыдущие волны добавляли страны в cities без параллельного
  // добавления в этот справочник, пробел вне скоупа этой задачи).
  "costa-rica": { prepositional: "Коста-Рике", accusative: "Коста-Рику", genitive: "Коста-Рики" },
  croatia: { prepositional: "Хорватии", accusative: "Хорватию", genitive: "Хорватии" },
  // 2026-10-20: Куба, Никарагуа, Намибия — 3 новые страны каталога (Гавана,
  // Манагуа, Виндхук), см. lib/visa.ts этой волны. Куба — идиоматическое
  // исключение из общего правила «остров → на»/«страна → в»: по-русски
  // устойчиво «на Кубе» (как «на острове»), а не «в Кубе» — винительный
  // соответственно «на Кубу». Никарагуа — несклоняемое иностранное
  // название на «-уа» (как «Манагуа» в lib/city-prepositional.ts):
  // все падежи совпадают с именительным.
  cuba: { prepositional: "Кубе", accusative: "Кубу", genitive: "Кубы", prep: "на" },
  // Острова и островные государства — предлог «на», а не «в».
  cyprus: { prepositional: "Кипре", accusative: "Кипр", genitive: "Кипра", prep: "на" },
  "czech-republic": { prepositional: "Чехии", accusative: "Чехию", genitive: "Чехии" },
  denmark: { prepositional: "Дании", accusative: "Данию", genitive: "Дании" },
  egypt: { prepositional: "Египте", accusative: "Египет", genitive: "Египта" },
  "el-salvador": { prepositional: "Сальвадоре", accusative: "Сальвадор", genitive: "Сальвадора" },
  estonia: { prepositional: "Эстонии", accusative: "Эстонию", genitive: "Эстонии" },
  // Островное государство — предлог «на».
  fiji: { prepositional: "Фиджи", accusative: "Фиджи", genitive: "Фиджи", prep: "на" },
  finland: { prepositional: "Финляндии", accusative: "Финляндию", genitive: "Финляндии" },
  france: { prepositional: "Франции", accusative: "Францию", genitive: "Франции", prep: "во" },
  georgia: { prepositional: "Грузии", accusative: "Грузию", genitive: "Грузии" },
  germany: { prepositional: "Германии", accusative: "Германию", genitive: "Германии" },
  greece: { prepositional: "Греции", accusative: "Грецию", genitive: "Греции" },
  "hong-kong": { prepositional: "Гонконге", accusative: "Гонконг", genitive: "Гонконга" },
  hungary: { prepositional: "Венгрии", accusative: "Венгрию", genitive: "Венгрии" },
  iceland: { prepositional: "Исландии", accusative: "Исландию", genitive: "Исландии" },
  india: { prepositional: "Индии", accusative: "Индию", genitive: "Индии" },
  indonesia: { prepositional: "Индонезии", accusative: "Индонезию", genitive: "Индонезии" },
  ireland: { prepositional: "Ирландии", accusative: "Ирландию", genitive: "Ирландии" },
  israel: { prepositional: "Израиле", accusative: "Израиль", genitive: "Израиля" },
  italy: { prepositional: "Италии", accusative: "Италию", genitive: "Италии" },
  japan: { prepositional: "Японии", accusative: "Японию", genitive: "Японии" },
  jordan: { prepositional: "Иордании", accusative: "Иорданию", genitive: "Иордании" },
  kazakhstan: { prepositional: "Казахстане", accusative: "Казахстан", genitive: "Казахстана" },
  kenya: { prepositional: "Кении", accusative: "Кению", genitive: "Кении" },
  kyrgyzstan: { prepositional: "Кыргызстане", accusative: "Кыргызстан", genitive: "Кыргызстана" },
  // 2026-11-27: Лаос и Мальдивы — 2 новые страны волны Вьентьян/Мале/
  // Сиануквиль/Кампот/Чианграй/Джохор-Бару/Дуррес/Вунгтау (эта волна не
  // добавила падежи для Албании/Камбоджи/Таиланда/Малайзии/Вьетнама —
  // они уже были в справочнике раньше).
  laos: { prepositional: "Лаосе", accusative: "Лаос", genitive: "Лаоса" },
  latvia: { prepositional: "Латвии", accusative: "Латвию", genitive: "Латвии" },
  lithuania: { prepositional: "Литве", accusative: "Литву", genitive: "Литвы" },
  malaysia: { prepositional: "Малайзии", accusative: "Малайзию", genitive: "Малайзии" },
  maldives: { prepositional: "Мальдивах", accusative: "Мальдивы", genitive: "Мальдив", prep: "на" },
  malta: { prepositional: "Мальте", accusative: "Мальту", genitive: "Мальты", prep: "на" },
  mexico: { prepositional: "Мексике", accusative: "Мексику", genitive: "Мексики" },
  moldova: { prepositional: "Молдове", accusative: "Молдову", genitive: "Молдовы" },
  montenegro: { prepositional: "Черногории", accusative: "Черногорию", genitive: "Черногории" },
  // Несклоняемые.
  morocco: { prepositional: "Марокко", accusative: "Марокко", genitive: "Марокко" },
  namibia: { prepositional: "Намибии", accusative: "Намибию", genitive: "Намибии" },
  nepal: { prepositional: "Непале", accusative: "Непал", genitive: "Непала" },
  // Несклоняемое иностранное название на «-уа» — все падежи совпадают с
  // именительным (см. комментарий у «cuba» выше и «Манагуа» в
  // lib/city-prepositional.ts).
  nicaragua: { prepositional: "Никарагуа", accusative: "Никарагуа", genitive: "Никарагуа" },
  netherlands: { prepositional: "Нидерландах", accusative: "Нидерланды", genitive: "Нидерландов" },
  "new-zealand": {
    prepositional: "Новой Зеландии",
    accusative: "Новую Зеландию",
    genitive: "Новой Зеландии",
  },
  "north-macedonia": {
    prepositional: "Северной Македонии",
    accusative: "Северную Македонию",
    genitive: "Северной Македонии",
  },
  // 2026-11-10: Норвегия — новая страна каталога (Осло), см. lib/visa.ts
  // этой волны.
  norway: { prepositional: "Норвегии", accusative: "Норвегию", genitive: "Норвегии" },
  oman: { prepositional: "Омане", accusative: "Оман", genitive: "Омана" },
  panama: { prepositional: "Панаме", accusative: "Панаму", genitive: "Панамы" },
  peru: { prepositional: "Перу", accusative: "Перу", genitive: "Перу" },
  philippines: {
    prepositional: "Филиппинах",
    accusative: "Филиппины",
    genitive: "Филиппин",
    prep: "на",
  },
  poland: { prepositional: "Польше", accusative: "Польшу", genitive: "Польши" },
  portugal: { prepositional: "Португалии", accusative: "Португалию", genitive: "Португалии" },
  qatar: { prepositional: "Катаре", accusative: "Катар", genitive: "Катара" },
  romania: { prepositional: "Румынии", accusative: "Румынию", genitive: "Румынии" },
  russia: { prepositional: "России", accusative: "Россию", genitive: "России" },
  rwanda: { prepositional: "Руанде", accusative: "Руанду", genitive: "Руанды" },
  "saudi-arabia": {
    prepositional: "Саудовской Аравии",
    accusative: "Саудовскую Аравию",
    genitive: "Саудовской Аравии",
  },
  senegal: { prepositional: "Сенегале", accusative: "Сенегал", genitive: "Сенегала" },
  serbia: { prepositional: "Сербии", accusative: "Сербию", genitive: "Сербии" },
  singapore: { prepositional: "Сингапуре", accusative: "Сингапур", genitive: "Сингапура" },
  slovakia: { prepositional: "Словакии", accusative: "Словакию", genitive: "Словакии" },
  slovenia: { prepositional: "Словении", accusative: "Словению", genitive: "Словении" },
  "south-africa": { prepositional: "ЮАР", accusative: "ЮАР", genitive: "ЮАР" },
  "south-korea": {
    prepositional: "Южной Корее",
    accusative: "Южную Корею",
    genitive: "Южной Кореи",
  },
  spain: { prepositional: "Испании", accusative: "Испанию", genitive: "Испании" },
  "sri-lanka": {
    prepositional: "Шри-Ланке",
    accusative: "Шри-Ланку",
    genitive: "Шри-Ланки",
    prep: "на",
  },
  sweden: { prepositional: "Швеции", accusative: "Швецию", genitive: "Швеции" },
  switzerland: { prepositional: "Швейцарии", accusative: "Швейцарию", genitive: "Швейцарии" },
  taiwan: { prepositional: "Тайване", accusative: "Тайвань", genitive: "Тайваня", prep: "на" },
  tajikistan: { prepositional: "Таджикистане", accusative: "Таджикистан", genitive: "Таджикистана" },
  thailand: { prepositional: "Таиланде", accusative: "Таиланд", genitive: "Таиланда" },
  tunisia: { prepositional: "Тунисе", accusative: "Тунис", genitive: "Туниса" },
  turkey: { prepositional: "Турции", accusative: "Турцию", genitive: "Турции" },
  uae: { prepositional: "ОАЭ", accusative: "ОАЭ", genitive: "ОАЭ" },
  "united-kingdom": {
    prepositional: "Великобритании",
    accusative: "Великобританию",
    genitive: "Великобритании",
  },
  uruguay: { prepositional: "Уругвае", accusative: "Уругвай", genitive: "Уругвая" },
  usa: { prepositional: "США", accusative: "США", genitive: "США" },
  uzbekistan: { prepositional: "Узбекистане", accusative: "Узбекистан", genitive: "Узбекистана" },
  vietnam: { prepositional: "Вьетнаме", accusative: "Вьетнам", genitive: "Вьетнама", prep: "во" },
  // 2026-12-01 (SEO-аудит 2026-11-30, R-01): 8 стран каталога были без записи
  // (см. комментарии выше про известный пробел) — на страницах появлялось
  // «Переезд в Танзания», «в Монголия». Маврикий и Северный Кипр — острова,
  // предлог «на».
  "bosnia-and-herzegovina": {
    prepositional: "Боснии и Герцеговине",
    accusative: "Боснию и Герцеговину",
    genitive: "Боснии и Герцеговины",
  },
  "dominican-republic": {
    prepositional: "Доминиканской Республике",
    accusative: "Доминиканскую Республику",
    genitive: "Доминиканской Республики",
  },
  ecuador: { prepositional: "Эквадоре", accusative: "Эквадор", genitive: "Эквадора" },
  mauritius: { prepositional: "Маврикии", accusative: "Маврикий", genitive: "Маврикия", prep: "на" },
  mongolia: { prepositional: "Монголии", accusative: "Монголию", genitive: "Монголии" },
  "northern-cyprus": {
    prepositional: "Северном Кипре",
    accusative: "Северный Кипр",
    genitive: "Северного Кипра",
    prep: "на",
  },
  paraguay: { prepositional: "Парагвае", accusative: "Парагвай", genitive: "Парагвая" },
  tanzania: { prepositional: "Танзании", accusative: "Танзанию", genitive: "Танзании" },
};

function prepOf(slug: string): string {
  return CASES[slug]?.prep ?? "в";
}

/** «в Грузии», «на Кипре» — где, предложный падеж с предлогом. */
export function countryIn(slug: string, nameRu: string): string {
  const c = CASES[slug];
  return c ? `${prepOf(slug)} ${c.prepositional}` : `в ${nameRu}`;
}

/** «в Грузию», «на Кипр» — куда, винительный падеж с предлогом. */
export function countryTo(slug: string, nameRu: string): string {
  const c = CASES[slug];
  return c ? `${prepOf(slug)} ${c.accusative}` : `в ${nameRu}`;
}

/** «Грузии», «Кипра» — родительный падеж без предлога («города Грузии»). */
export function countryOf(slug: string, nameRu: string): string {
  return CASES[slug]?.genitive ?? nameRu;
}

/** «Грузию», «Кипр» — винительный БЕЗ предлога («вопросы про Грузию»). */
export function countryAccusative(slug: string, nameRu: string): string {
  return CASES[slug]?.accusative ?? nameRu;
}

/** Есть ли слаг в словаре — для тестов покрытия каталога. */
export function hasCountryCases(slug: string): boolean {
  return slug in CASES;
}

/**
 * Падежные формы страны без предлога (предложный/винительный/родительный) —
 * для фаззи-сопоставления заголовков блога с темой-страной, см.
 * lib/blog-city-match.ts::matchCountryInTitle(). Раньше матчер искал только
 * ИМЕНИТЕЛЬНЫЙ падеж (`country_ru` из cities) — заголовки вида «ВНЖ Сербии»,
 * «Переезд в Японию», «Виза в Канаду для россиян» не матчились вовсе, статьи
 * падали в общий фолбэк вместо точной страны (аудит 2026-11-16).
 *
 * «Россия» намеренно исключена: её родительный/винительный («из России»,
 * «вернуться в Россию») — это почти всегда контекст «откуда уезжают», а не
 * тема статьи (целевая страна). Если бы «Россия» участвовала в этом
 * сопоставлении, то КАЖДЫЙ заголовок вида «Переезд в X из России» находил бы
 * ДВЕ страны (целевую X и Россию) и матчер откатывался бы на null из-за
 * неоднозначности — именно так ломался «pereezd-v-yaponiyu-2026» при первой
 * попытке фикса.
 */
export function countryCaseForms(slug: string): string[] {
  if (slug === "russia") return [];
  const c = CASES[slug];
  if (!c) return [];
  return Array.from(new Set([c.prepositional, c.accusative, c.genitive]));
}
