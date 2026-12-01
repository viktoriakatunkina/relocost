// Визовый режим для граждан РФ (туристический въезд).
//
// ВАЖНО: данные предварительные, по состоянию на 2026 год, и требуют сверки
// перед публикацией — визовые правила меняются. Маппинг по country_slug
// (как в cities.country_slug), легко редактируется вручную.
//
//   "visa_free"     — въезд без заранее оформленной визы: безвиз, виза по
//                     прилёту (visa-on-arrival) или штамп на границе.
//   "visa_required" — визу нужно оформлять заранее (включая Шенген, e-visa,
//                     которую получают до поездки).
//
// Принцип консервативности: если по стране нет уверенности — ставим
// "visa_required". Такие страны перечислены в комментарии VISA_NEEDS_REVIEW.

export type VisaStatus = "visa_free" | "visa_required";

export const VISA_BY_COUNTRY: Record<string, VisaStatus> = {
  // --- Без визы / виза по прилёту / штамп на границе ---
  armenia: "visa_free", // безвиз
  azerbaijan: "visa_free", // безвиз, но срок сокращён с 180 до 90 дней в год с 01.01.2025; e-visa/СНГ-режим для турпоездок
  belarus: "visa_free", // союзное государство
  georgia: "visa_free", // безвиз до 1 года
  // 2026-11-16 (аудит после бага с Черногорией): проверено — с ноября 2026
  // Казахстан вводит обязательное электронное разрешение QazETA (аналог
  // ETA-IL/K-ETA в этом файле) для граждан стран без визы, включая Россию:
  // с 01.11.2026 для авиарейсов, поэтапно с 15.11 и 30.11.2026 для
  // автомобильных погранпереходов. Разрешение не меняет визовый статус
  // (по-прежнему не нужна виза заранее) — не укладывается в бинарный
  // статус, это не виза, а обязательный документ, похожий на другие ETA в
  // этом каталоге. Лимит пребывания для россиян — 90 дней за 180-дневный
  // период. Источник: meduza.io, kyivpost.com (официального текста на
  // adilet.zan.kz о самой ETA на дату проверки не найдено — см.
  // VISA_SOURCES.kazakhstan, ссылка там про безвиз, не про QazETA).
  kazakhstan: "visa_free", // безвиз (но с 11.2026 обязательна электронная QazETA)
  kyrgyzstan: "visa_free", // безвиз
  moldova: "visa_free", // безвиз
  russia: "visa_free", // внутренние переезды — виза не нужна
  serbia: "visa_free", // безвиз до 30 дней
  tajikistan: "visa_free", // безвиз
  uzbekistan: "visa_free", // безвиз
  turkey: "visa_free", // безвиз до 60 дней
  thailand: "visa_free", // безвиз до 30 дней (сокращено с 60 дней с 15.09.2026)
  uae: "visa_free", // безвиз до 90 дней
  indonesia: "visa_free", // виза по прилёту (VOA), Бали
  // 2026-11-12: с 1 ноября 2026 Черногория перешла на визовый режим для
  // граждан РФ (решение правительства от 23.07.2026, источник — gov.me,
  // см. VISA_SOURCES.montenegro). Прежний безвиз (30 дней) больше не действует.
  montenegro: "visa_required",
  qatar: "visa_free", // безвиз
  bahrain: "visa_free", // виза по прилёту / e-visa по прилёту
  oman: "visa_free", // безвиз до 14 дней
  maldives: "visa_free", // виза по прилёту (на всякий — нет в БД)
  sri_lanka: "visa_free", // ETA по прилёту / онлайн — фактически без заранее оформленной визы
  "sri-lanka": "visa_free",
  malaysia: "visa_free", // безвиз до 30 дней
  philippines: "visa_free", // безвиз до 30 дней
  morocco: "visa_free", // безвиз до 90 дней
  tunisia: "visa_free", // безвиз до 90 дней
  // ТРЕБУЕТ ПРОВЕРКИ (2026-11-16): источники противоречат друг другу —
  // часть указывает, что виза по прилёту для граждан России в аэропортах
  // до сих пор доступна (как и было на момент прошлой проверки), другая
  // часть пишет, что безвизового туристического режима с Камбоджей нет и
  // нужна e-visa заранее (3-5 рабочих дней обработки) через evisa.gov.kh —
  // по собственному определению этого файла предварительно оформленная
  // e-visa должна считаться visa_required, а не visa_free. Официального
  // источника с однозначным ответом не нашлось. Значение НЕ менял —
  // оставил как было, решение по статусу и формулировке — на Виктории.
  cambodia: "visa_free", // виза по прилёту / e-visa
  nepal: "visa_free", // виза по прилёту
  // 2026-11-16 (аудит после бага с Черногорией): исправлен устаревший
  // комментарий — ранее для туристов была виза по прилёту, но с 13.12.2025
  // вступило в силу межправительственное соглашение о полном безвизовом
  // режиме (подписано 20.08.2025 в Москве), визовый статус (visa_free) не
  // менялся, только механизм. До 30 дней за одну поездку, суммарно не
  // более 90 дней за календарный год; для работы/учёбы/бизнеса виза
  // нужна. Источники: expert.ru, snob.ru, iz.ru (2025-12-13).
  jordan: "visa_free", // безвиз до 30 дней за визит / 90 дней в год (с 13.12.2025, ранее — виза по прилёту)
  argentina: "visa_free", // безвиз до 90 дней
  brazil: "visa_free", // безвиз до 90 дней
  mexico: "visa_free", // безвиз до 180 дней, но при прилете самолетом обязательно бесплатное электронное разрешение SAE (30 дней, один въезд); по суше/морю нужна виза (gob.mx/inm, сверено 2026-12-01)
  "south-korea": "visa_free", // безвиз до 60 дней (требуется K-ETA онлайн, но не консульская виза)
  // Переведены в «Без визы» по решению Виктории (2026-06-17): виза по прилёту /
  // e-visa / нюансы режима описываются текстом внутри страниц страны и города.
  egypt: "visa_free", // виза по прилёту
  israel: "visa_free", // безвиз до 90 дней (с 2025 дополнительно требуется ETA-IL онлайн заранее)
  china: "visa_free", // с 15.09.2025 индивидуальный безвиз (не только групповой), продлён до 31.12.2027
  vietnam: "visa_free", // e-visa оформляется онлайн; нюансы — внутри страницы

  // 2026-09-29: батч-проверка визовых источников по всем 80 странам (см.
  // VISA_SOURCES) нашла 9 расхождений кода с реальностью — 7 ниже добавлены
  // новыми, 2 выше в разделе "нужна виза" исправлены (см. комментарии там).
  chile: "visa_free", // безвиз до 90 дней (соглашение РФ-Чили с 2010)
  colombia: "visa_free", // безвиз до 90 дней (соглашение с 13.03.2011)
  "hong-kong": "visa_free", // безвиз 14 дней (взаимное соглашение с 2009)
  "northern-cyprus": "visa_free", // виза по прилёту в аэропорту Эрджан до 90 дней
  peru: "visa_free", // безвиз до 90 дней (соглашение с июня 2011)
  "south-africa": "visa_free", // безвиз до 90 дней
  uruguay: "visa_free", // безвиз до 90 дней за 180-дневный период

  // 2026-10-14: новые страны каталога (Улан-Батор, Занзибар) — проверено
  // напрямую на kdmid.ru (консульский портал МИД РФ), см. VISA_SOURCES.
  mongolia: "visa_free", // безвиз до 30 дней за визит, суммарно до 90 дней за 180-дневный период
  tanzania: "visa_free", // виза по прилёту в пункте въезда либо e-visa заранее — 50$, до 90 дней однократно

  // 2026-10-15: новые страны каталога (Асунсьон, Маврикий) — проверено
  // напрямую на kdmid.ru (консульский портал МИД РФ), см. VISA_SOURCES. Для
  // долгосрочного проживания без права работать на местном рынке у
  // Маврикия есть отдельная бесплатная Premium Visa (до 1 года, источник —
  // residency.mu/edbmauritius.org, не отражено в этом бинарном поле — см.
  // visa_steps в lib/cities-content.ts).
  paraguay: "visa_free", // безвиз до 90 дней за каждый 180-дневный период (межправительственное соглашение)
  mauritius: "visa_free", // безвиз до 60 дней (из расчета 90 дней за каждые 180)

  // 2026-10-16: новые страны каталога (Кито, Санто-Доминго, Сараево) —
  // проверено напрямую на kdmid.ru (консульский портал МИД РФ), см.
  // VISA_SOURCES. Босния и Герцеговина — ВАЖНО: режим короче привычных
  // 90/180, всего 30 дней за каждые 60 дней — отражено текстом на странице
  // города/визы, это поле лишь бинарный статус "нужна ли виза заранее".
  ecuador: "visa_free", // безвиз до 90 дней за каждый 180-дневный период (соглашение от 24.11.2012)
  "dominican-republic": "visa_free", // безвиз до 60 дней за каждый 180-дневный период (соглашение от 15.12.2020)
  "bosnia-and-herzegovina": "visa_free", // безвиз до 30 дней за каждый 60-дневный период (соглашение от 31.05.2013) — короче, чем у соседей по Балканам

  // 2026-10-19: новые страны каталога (Панама-Сити, Ла-Пас) — проверено
  // напрямую на kdmid.ru (консульский портал МИД РФ), см. VISA_SOURCES.
  panama: "visa_free", // безвиз до 90 дней за каждый 180-дневный период
  bolivia: "visa_free", // безвиз до 90 дней за каждый 180-дневный период (соглашение от 03.10.2016)

  // 2026-10-19: новые страны каталога (Сан-Хосе, Эр-Рияд, Кигали, Сува) —
  // проверено напрямую на kdmid.ru, см. VISA_SOURCES. Саудовская Аравия —
  // ВАЖНО: лимит 90 дней считается не за 180-дневный период, как у
  // большинства visa_free стран каталога, а за КАЛЕНДАРНЫЙ год; соглашение
  // вступило в силу только 11.05.2026 (совсем свежее изменение режима на
  // дату проверки) и не распространяется на хадж/умру в период хаджа,
  // учёбу, постоянное проживание или трудовую деятельность — эти нюансы не
  // укладываются в бинарный статус, описаны текстом на странице города.
  // Руанда классифицирована как visa_free по тому же принципу, что
  // Индонезия/Таиланд в этом файле — виза оформляется по прилёту (30 дней,
  // 50 долл. США), не требует предварительного обращения в посольство;
  // дипломатические/служебные паспорта въезжают без визы вовсе с
  // 05.02.2025.
  "costa-rica": "visa_free", // безвиз до 90 дней от даты въезда (соглашение от 25.05.2019)
  "saudi-arabia": "visa_free", // безвиз до 90 дней за календарный год (соглашение вступило в силу 11.05.2026)
  // ТРЕБУЕТ ПРОВЕРКИ (2026-11-16): источники противоречивы и kdmid.ru
  // (текущий sourceUrl) при повторной проверке не дал раздела про
  // визовые требования. Коммерческие визовые сервисы (evisas.io, visago)
  // описывают это как обязательную eVisa, оформляемую ЗАРАНЕЕ (3-7 рабочих
  // дней обработки) — по определению этого файла такая e-visa должна
  // считаться visa_required, а не "виза по прилёту"/visa_free. Другие
  // источники говорят о визе по прилёту как об одном из вариантов. Единого
  // официального подтверждения не нашлось. Значение НЕ менял — оставил как
  // было, решение по статусу и формулировке — на Виктории.
  rwanda: "visa_free", // виза по прилёту, 30 дней / 50 долл. США
  fiji: "visa_free", // штамп на границе бесплатно, до 90 дней

  // --- Нужна виза заранее (Шенген/ЕС/e-visa заранее/консульская) ---
  bulgaria: "visa_required", // ЕС / Шенген
  croatia: "visa_required", // Шенген
  cyprus: "visa_required", // pro-visa отменена с января 2025, теперь обычная категория C/D
  "czech-republic": "visa_required", // Шенген (фактически туристические визы не выдаются с 25.10.2022)
  greece: "visa_required", // Шенген
  hungary: "visa_required", // Шенген
  portugal: "visa_required", // Шенген
  spain: "visa_required", // Шенген
  india: "visa_required", // e-visa оформляется заранее
  // 2026-09-29 (батч-проверка): было visa_free — сезонный безвиз отменён
  // постановлением Совета министров Албании от 20.04.2023 и не восстановлен.
  // Нужна e-Viza заранее (~30-50 евро, ~1 месяц рассмотрения). Источник —
  // e-visa.al, см. VISA_SOURCES.albania. Это была активная ошибка на сайте
  // (обещали безвиз, которого нет) — важно не откатить случайно.
  albania: "visa_required",
  // 2026-09-29 (батч-проверка): было visa_free — безвиз отменён в
  // одностороннем порядке 15.03.2022. Нужна виза C/D заранее (кроме
  // держателей действующей многократной Шенген-визы — им можно без визы до
  // 15 дней, этот нюанс не укладывается в бинарный статус, описать текстом
  // на странице страны). Источник — kdmid.ru, см. VISA_SOURCES.
  "north-macedonia": "visa_required",
  // 2026-10-19: новая страна каталога (Окленд) — проверено напрямую на
  // kdmid.ru, см. VISA_SOURCES.new-zealand. В отличие от Панамы и Боливии
  // (эта же волна) безвизового режима и визы по прилёту нет — нужна
  // визитёрская виза заранее.
  "new-zealand": "visa_required",
  // 2026-10-19: новая страна каталога (Дакар) — проверено напрямую на
  // kdmid.ru, см. VISA_SOURCES.senegal. В отличие от остальных четырёх
  // городов этой волны (Коста-Рика/Саудовская Аравия/Руанда/Фиджи) виза
  // нужна заранее для владельцев обычных гражданских паспортов — её
  // оформляют в Консульском отделе Посольства Сенегала в Москве
  // (у дипломатических/служебных паспортов — безвиз до 90 дней, этот
  // нюанс не укладывается в бинарный статус, описан текстом на странице).
  senegal: "visa_required",

  // 2026-10-19: новые страны каталога (Белиз-Сити, Сан-Сальвадор) —
  // проверено напрямую на kdmid.ru, см. VISA_SOURCES. Белиз: безвиз до 90
  // дней за 180-дневный период по соглашению от 23.09.2021, вступившему в
  // силу 12.01.2022. Сальвадор: безвиз до 90 дней за 180-дневный период —
  // тот же стандартный режим, что у большинства стран Латинской Америки в
  // этом каталоге (Боливия/Панама/Эквадор и т.д.).
  belize: "visa_free", // безвиз до 90 дней за каждый 180-дневный период (соглашение от 23.09.2021, в силе с 12.01.2022)
  "el-salvador": "visa_free", // безвиз до 90 дней за каждый 180-дневный период

  // 2026-10-20: новые страны каталога (Гавана, Манагуа, Виндхук) — проверено
  // напрямую на kdmid.ru, см. VISA_SOURCES. Все три — безвиз до 90 дней за
  // каждый 180-дневный период, тот же стандартный режим, что у большинства
  // стран Латинской Америки/Африки в этом каталоге. Куба — нюанс: безвиз
  // действует только для поездок до 90 дней; для пребывания дольше, учёбы
  // или работы нужна виза посольства Кубы в Москве — не укладывается в
  // бинарный статус, описано текстом на странице города.
  cuba: "visa_free", // безвиз до 90 дней, по заграничному паспорту (источник: kdmid.ru)
  nicaragua: "visa_free", // безвиз до 90 дней за 180-дневный период (соглашение в силе с июля 2010)
  namibia: "visa_free", // безвиз до 90 дней за 180-дневный период (соглашение в силе с 02.08.2021)

  // 2026-11-10: новая страна каталога (Осло) — проверено напрямую на
  // kdmid.ru. Норвегия — Шенгенская виза нужна заранее (соглашение от
  // 08.06.2007 только упрощает выдачу, не отменяет визу). ВАЖНО — два
  // нюанса, не укладывающихся в бинарный статус, описаны текстом на
  // странице города/визы: (1) прямого авиасообщения с Россией нет с
  // 27.02.2022 (закрытие воздушного пространства Норвегией для российских
  // судов) — лететь нужно через третьи страны (ОАЭ, Сербия, страны СНГ,
  // Турция); (2) с 29.05.2024 (ИСПРАВЛЕНО 2026-11-16: было ошибочно
  // написано 29.05.2026 — опечатка/перепутанный год, подтверждено
  // regjeringen.no и udi.no, см. VISA_SOURCES.norway) Норвегия ужесточила
  // правила въезда для россиян через внешнюю границу Шенгенской зоны с
  // туристическими и иными целями «не первостепенной важности» —
  // действуют исключения (виза, выданная самой Норвегией после
  // 30.05.2022; поездка к близким родственникам; работа/учёба в Норвегии
  // и т.п.). Новых изменений режима в 2026 году сверх этого не найдено.
  norway: "visa_required", // Шенген + доп. ограничения для туристических целей с 29.05.2024
};

// Спорные страны переведены в «Без визы» по решению Виктории (2026-06-17);
// визовые нюансы (сроки, e-visa, виза по прилёту) описываются текстом внутри
// страниц страны и города, а не на плашке.
export const VISA_NEEDS_REVIEW: string[] = [];

export type VisaInfo = {
  status: VisaStatus;
  label: "Без визы" | "Нужна виза";
};

// Источник + дата проверки визового режима — отдельно от VISA_BY_COUNTRY,
// чтобы не трогать 8 файлов, уже потребляющих getVisa()/VisaInfo (бейджи,
// фильтры и т.п.). Заполняется постепенно по мере проверки: страна без
// записи здесь просто не показывает строку "Проверено: DD.MM.YYYY" в блоке
// визы на странице страны/города — это НЕ ошибка, а честный признак того,
// что источник ещё не сверен (принцип из ТЗ: не выдумывать даты проверки).
// country_slug — тот же ключ, что в VISA_BY_COUNTRY.
export type VisaSource = {
  sourceUrl: string;
  verifiedAt: string; // "YYYY-MM-DD"
};

export const VISA_SOURCES: Partial<Record<string, VisaSource>> = {
  albania: { sourceUrl: "https://e-visa.al/", verifiedAt: "2026-09-29" },
  argentina: { sourceUrl: "https://efrus.cancilleria.gob.ar/es/visas-de-turismo-1", verifiedAt: "2026-09-29" },
  armenia: { sourceUrl: "https://www.mfa.am/ru/visa", verifiedAt: "2026-09-29" },
  australia: { sourceUrl: "https://russia.embassy.gov.au/mscw/visa_visitor_tourist.html", verifiedAt: "2026-09-29" },
  austria: { sourceUrl: "https://www.bmeia.gv.at/oeb-moskau/reisen-nach-oesterreich/einreise-und-aufenthalt/visum/", verifiedAt: "2026-09-29" },
  azerbaijan: { sourceUrl: "https://www.mfa.gov.az/en/category/visa/visa-free-countries", verifiedAt: "2026-09-29" },
  bahrain: { sourceUrl: "https://www.evisa.gov.bh/list-of-online-visa-country.html", verifiedAt: "2026-09-29" },
  belarus: { sourceUrl: "https://mfa.gov.by/visa/viezd_vyezd/agreement/", verifiedAt: "2026-09-29" },
  belgium: { sourceUrl: "https://russia.diplomatie.belgium.be/nl/naar-belgie-komen/visum-voor-belgie", verifiedAt: "2026-09-29" },
  belize: { sourceUrl: "https://www.kdmid.ru/docs/belize/information-about-the-country/", verifiedAt: "2026-10-19" },
  bolivia: { sourceUrl: "https://www.kdmid.ru/docs/bolivia/information-about-the-country/", verifiedAt: "2026-10-19" },
  "bosnia-and-herzegovina": { sourceUrl: "https://www.kdmid.ru/docs/bosnia-and-herzegovina/information-about-the-country/", verifiedAt: "2026-10-16" },
  brazil: { sourceUrl: "https://concordia.itamaraty.gov.br/detalhamento-acordo/6283", verifiedAt: "2026-09-29" },
  bulgaria: { sourceUrl: "https://www.mfa.bg/ru/embassies/russiacon1/2891", verifiedAt: "2026-09-29" },
  cambodia: { sourceUrl: "https://www.evisa.gov.kh", verifiedAt: "2026-09-29" },
  canada: { sourceUrl: "https://ircc.canada.ca/english/visit/visas.asp?country=Russia", verifiedAt: "2026-09-29" },
  chile: { sourceUrl: "https://www.minrel.gob.cl/europa/federacion-de-rusia", verifiedAt: "2026-09-29" },
  china: { sourceUrl: "https://english.www.gov.cn/news/202605/20/content_WS6a0d70aac6d00ca5f9a0b1fe.html", verifiedAt: "2026-09-29" },
  colombia: { sourceUrl: "https://www.cancilleria.gov.co/tramites_servicios/visa/lista-a-b-c", verifiedAt: "2026-09-29" },
  "costa-rica": { sourceUrl: "https://www.kdmid.ru/docs/costa-rica/information-about-the-country/", verifiedAt: "2026-10-19" },
  croatia: { sourceUrl: "https://mvep.gov.hr/page/179974", verifiedAt: "2026-09-29" },
  cuba: { sourceUrl: "https://www.kdmid.ru/docs/cuba/information-about-the-country/", verifiedAt: "2026-10-20" },
  cyprus: { sourceUrl: "https://mfa.gov.cy/visa-information.html", verifiedAt: "2026-09-29" },
  "czech-republic": { sourceUrl: "https://mzv.gov.cz/moscow/ru/vizy_i_konsulskaja/novosti/index.html", verifiedAt: "2026-09-29" },
  denmark: { sourceUrl: "https://um.dk/rusland/rejse-og-ophold/visum-og-opholdstilladelse", verifiedAt: "2026-09-29" },
  "dominican-republic": { sourceUrl: "https://www.kdmid.ru/docs/dominican-republic/information-about-the-country/", verifiedAt: "2026-10-16" },
  ecuador: { sourceUrl: "https://www.kdmid.ru/docs/ecuador/information-about-the-country/", verifiedAt: "2026-10-16" },
  egypt: { sourceUrl: "https://visa2egypt.gov.eg/eVisa/Home/HomePage", verifiedAt: "2026-09-29" },
  "el-salvador": { sourceUrl: "https://www.kdmid.ru/docs/salvador/information-about-the-country/", verifiedAt: "2026-10-19" },
  estonia: { sourceUrl: "https://kriis.ee/en/travelling-crossing-state-border/travelling-estonia/visas-russian-citizens", verifiedAt: "2026-09-29" },
  fiji: { sourceUrl: "https://www.kdmid.ru/docs/fiji/information-about-the-country/", verifiedAt: "2026-10-19" },
  finland: { sourceUrl: "https://finlandabroad.fi/web/cyp/current-affairs/-/asset_publisher/h5w4iTUJhNne/content/finland-significantly-restricts-the-non-essential-travel-of-russian-citizens/384951", verifiedAt: "2026-09-29" },
  france: { sourceUrl: "https://france-visas.gouv.fr/en/", verifiedAt: "2026-09-29" },
  georgia: { sourceUrl: "https://www.evisa.gov.ge/GeoVisa/en/VisaApp", verifiedAt: "2026-09-29" },
  germany: { sourceUrl: "https://germania.diplo.de/ru-ru/service/05-visaeinreise", verifiedAt: "2026-09-29" },
  greece: { sourceUrl: "https://www.mfa.gr/russia/visas.html?mission=mow&lang=extra1", verifiedAt: "2026-09-29" },
  "hong-kong": { sourceUrl: "https://www.immd.gov.hk/eng/services/visas/visit-transit/visit-visa-entry-permit.html", verifiedAt: "2026-09-29" },
  hungary: { sourceUrl: "https://moszkva.mfa.gov.hu/page/konzuli-dijak_", verifiedAt: "2026-09-29" },
  iceland: { sourceUrl: "https://www.government.is/topics/foreign-affairs/visa-to-iceland/", verifiedAt: "2026-09-29" },
  india: { sourceUrl: "https://indianvisaonline.gov.in/evisa/tvoa.html", verifiedAt: "2026-09-29" },
  indonesia: { sourceUrl: "https://evisa.imigrasi.go.id/front/info/evoa", verifiedAt: "2026-09-29" },
  ireland: { sourceUrl: "https://www.irishimmigration.ie/", verifiedAt: "2026-09-29" },
  israel: { sourceUrl: "https://embassies.gov.il/russia/en/announcements/important-information-travelers-israel-eta-il-requirement", verifiedAt: "2026-09-29" },
  italy: { sourceUrl: "https://consmosca.esteri.it/ru/servizi-consolari-e-visti/servizi-per-il-cittadino-straniero/visti/", verifiedAt: "2026-09-29" },
  japan: { sourceUrl: "https://www.ru.emb-japan.go.jp/itpr_ru/visainfo.html", verifiedAt: "2026-09-29" },
  jordan: { sourceUrl: "http://government.ru/en/docs/27246/", verifiedAt: "2026-11-16" },
  kazakhstan: { sourceUrl: "https://www.adilet.zan.kz/rus/docs/P050000494_", verifiedAt: "2026-09-29" },
  kenya: { sourceUrl: "https://www.etakenya.go.ke", verifiedAt: "2026-09-29" },
  kyrgyzstan: { sourceUrl: "https://e-consul.gov.kg/visa-types/", verifiedAt: "2026-09-29" },
  latvia: { sourceUrl: "https://www2.mfa.gov.lv/en/moscow/consular-information/entry-into-latvia-by-citizens-of-russian-federation", verifiedAt: "2026-09-29" },
  lithuania: { sourceUrl: "https://ru.mfa.lt/konsuline-informacija/aktualiausia-konsuline-informacija/vizos/40", verifiedAt: "2026-09-29" },
  malaysia: { sourceUrl: "https://www.kln.gov.my/web/rus_moscow/requirement_foreigner", verifiedAt: "2026-09-29" },
  malta: { sourceUrl: "https://visa.vfsglobal.com/one-pager/malta/russia/english/", verifiedAt: "2026-09-29" },
  mauritius: { sourceUrl: "https://www.kdmid.ru/docs/mauritius/information-about-the-country/", verifiedAt: "2026-10-15" },
  mexico: { sourceUrl: "https://www.inm.gob.mx/sae/publico/ru/solicitud.html", verifiedAt: "2026-12-01" },
  moldova: { sourceUrl: "https://mfa.gov.md/ru/content/vizovyy-rezhim-dlya-grazhdan-drugih-gosudarstv", verifiedAt: "2026-09-29" },
  mongolia: { sourceUrl: "https://www.kdmid.ru/docs/mongolia/information-about-the-country/", verifiedAt: "2026-10-14" },
  namibia: { sourceUrl: "https://www.kdmid.ru/docs/namibia/information-about-the-country/", verifiedAt: "2026-10-20" },
  nicaragua: { sourceUrl: "https://www.kdmid.ru/docs/nicaragua/information-about-the-country/", verifiedAt: "2026-10-20" },
  montenegro: { sourceUrl: "https://www.gov.me/amp/clanak/crna-gora-u-potpunosti-uskladila-viznu-politiku-sa-evropskom-unijom-gradanima-brojnih-zemalja-dostupnije-podnosenje-zahtjeva-za-crnogorsku-vizu", verifiedAt: "2026-11-12" },
  morocco: { sourceUrl: "https://www.consulat.ma/index.php/en/list-countries-whose-citizens-are-exempted-entry-visa-morocco", verifiedAt: "2026-09-29" },
  nepal: { sourceUrl: "https://ntb.gov.np/plan-your-trip/before-you-come/tourist-visa", verifiedAt: "2026-09-29" },
  netherlands: { sourceUrl: "https://www.nederlandwereldwijd.nl/visum-nederland/schengenvisum/aanvragen-rusland", verifiedAt: "2026-09-29" },
  "new-zealand": { sourceUrl: "https://www.kdmid.ru/docs/new-zealand/information-about-the-country/", verifiedAt: "2026-10-19" },
  "north-macedonia": { sourceUrl: "https://www.kdmid.ru/docs/macedonia/information-about-the-country/", verifiedAt: "2026-09-29" },
  "northern-cyprus": { sourceUrl: "https://mfa.gov.ct.tr/consular-info/visa-regulations/", verifiedAt: "2026-09-29" },
  norway: { sourceUrl: "https://www.udi.no/en/latest/restricting-the-possibilities-of-entry-for-russian-citizens/", verifiedAt: "2026-11-16" },
  oman: { sourceUrl: "https://www.kdmid.ru/docs/oman/information-about-the-country/", verifiedAt: "2026-09-29" },
  panama: { sourceUrl: "https://www.kdmid.ru/docs/panama/information-about-the-country/", verifiedAt: "2026-10-19" },
  paraguay: { sourceUrl: "https://www.kdmid.ru/docs/paraguay/information-about-the-country/", verifiedAt: "2026-10-15" },
  peru: { sourceUrl: "https://www.kdmid.ru/docs/peru/information-about-the-country/", verifiedAt: "2026-09-29" },
  philippines: { sourceUrl: "https://moscowpe.dfa.gov.ph/consular-services/consular-visa/visa", verifiedAt: "2026-09-29" },
  poland: { sourceUrl: "https://www.gov.pl/web/rosja/wizy-informacje-ogolne", verifiedAt: "2026-09-29" },
  portugal: { sourceUrl: "https://vistos.mne.gov.pt/pt/vistos-schengen/informacao-geral/quem-precisa-de-visto", verifiedAt: "2026-09-29" },
  qatar: { sourceUrl: "https://www.kdmid.ru/docs/qatar/information-about-the-country/", verifiedAt: "2026-09-29" },
  romania: { sourceUrl: "https://www.mae.ro/travel-conditions/3740", verifiedAt: "2026-09-29" },
  rwanda: { sourceUrl: "https://www.kdmid.ru/docs/rwanda/information-about-the-country/", verifiedAt: "2026-10-19" },
  "saudi-arabia": { sourceUrl: "https://www.kdmid.ru/docs/saudi-arabia/information-about-the-country/", verifiedAt: "2026-10-19" },
  senegal: { sourceUrl: "https://www.kdmid.ru/docs/senegal/information-about-the-country/", verifiedAt: "2026-10-19" },
  serbia: { sourceUrl: "https://www.mfa.gov.rs/en/citizens/travel-serbia/visa-regime/ruska-federacija", verifiedAt: "2026-09-29" },
  singapore: { sourceUrl: "https://www.ica.gov.sg/enter-transit-depart/entering-singapore/visa_requirements/visa-detail-page/russia", verifiedAt: "2026-09-29" },
  slovakia: { sourceUrl: "https://www.mzv.sk/en/web/moskva-en/services/visa_information", verifiedAt: "2026-09-29" },
  slovenia: { sourceUrl: "http://www.moscow.embassy.si/index.php?id=4365&L=1", verifiedAt: "2026-09-29" },
  "south-africa": { sourceUrl: "https://www.kdmid.ru/docs/south-africa/information-about-the-country/", verifiedAt: "2026-09-29" },
  "south-korea": { sourceUrl: "https://overseas.mofa.go.kr/ru-ru/brd/m_7334/view.do?seq=761218&page=1", verifiedAt: "2026-09-29" },
  spain: { sourceUrl: "https://www.exteriores.gob.es/es/ServiciosAlCiudadano/Paginas/Servicios-consulares.aspx?scco=Rusia&scd=203&scca=Visados&scs=Visado+de+estancia+%28visado+Schengen%29", verifiedAt: "2026-09-29" },
  "sri-lanka": { sourceUrl: "https://eta.gov.lk/", verifiedAt: "2026-09-29" },
  sweden: { sourceUrl: "https://www.swedenabroad.se/en/about-sweden-non-swedish-citizens/russia/going-to-sweden/travelling-to-sweden/", verifiedAt: "2026-09-29" },
  switzerland: { sourceUrl: "https://www.eda.admin.ch/countries/russia/en/home/visa/entry-ch/up-90-days/do-i-need-a-schengen-visa.html", verifiedAt: "2026-09-29" },
  taiwan: { sourceUrl: "https://visawebapp.boca.gov.tw/BOCA_EVISA/MRV04FORM.do", verifiedAt: "2026-09-29" },
  tajikistan: { sourceUrl: "https://consular.tj/citizens/11-visa-free.html", verifiedAt: "2026-09-29" },
  tanzania: { sourceUrl: "https://www.kdmid.ru/docs/tanzania/information-about-the-country/", verifiedAt: "2026-10-14" },
  thailand: { sourceUrl: "https://image.mfa.go.th/mfa/0/wdW3FTtVMc/2026-05-22/thai-visa-exemption-table.pdf", verifiedAt: "2026-09-29" },
  tunisia: { sourceUrl: "https://www.kdmid.ru/docs/tunisia/information-about-the-country/", verifiedAt: "2026-09-29" },
  turkey: { sourceUrl: "https://www.mfa.gov.tr/visa-information-for-foreigners.en.mfa", verifiedAt: "2026-09-29" },
  uae: { sourceUrl: "https://www.mofa.gov.ae/en/missions/moscow/services/visas", verifiedAt: "2026-09-29" },
  "united-kingdom": { sourceUrl: "https://www.gov.uk/world/coming-to-the-uk-russia", verifiedAt: "2026-09-29" },
  uruguay: { sourceUrl: "https://www.kdmid.ru/docs/uruguay/information-about-the-country/", verifiedAt: "2026-09-29" },
  usa: { sourceUrl: "https://travel.state.gov/content/travel/en/us-visas/tourism-visit/visitor.html/visa", verifiedAt: "2026-09-29" },
  uzbekistan: { sourceUrl: "https://gov.uz/mfa/ru/consular/visa/", verifiedAt: "2026-09-29" },
  vietnam: { sourceUrl: "https://evisa.xuatnhapcanh.gov.vn/trang-chu-ttdt", verifiedAt: "2026-09-29" },
};

export function getVisaSource(countrySlug: string | null | undefined): VisaSource | null {
  if (!countrySlug) return null;
  return VISA_SOURCES[countrySlug] ?? null;
}

// Факты для FAQ/текстов, где нельзя гадать: статус + источник + дата проверки.
// null, если у страны нет ЯВНОЙ записи в VISA_BY_COUNTRY или нет сверенного
// источника в VISA_SOURCES — тогда вопрос про визу на странице не показываем
// (getVisa() для неизвестной страны консервативно вернул бы "visa_required",
// но это не проверенный факт). Срок безвиза в структуре данных не хранится
// (только в комментариях), поэтому здесь его нет.
export function getVisaFacts(
  countrySlug: string | null | undefined,
): { status: VisaStatus; sourceUrl: string; verifiedAt: string } | null {
  if (!countrySlug) return null;
  const status = VISA_BY_COUNTRY[countrySlug];
  const source = VISA_SOURCES[countrySlug];
  if (!status || !source) return null;
  return { status, sourceUrl: source.sourceUrl, verifiedAt: source.verifiedAt };
}

// Возвращает визовый статус по стране города. Ключ — country_slug.
// Неизвестная страна → консервативно "visa_required".
export function getVisa(
  city: { country_slug: string | null } | null | undefined
): VisaInfo {
  const slug = city?.country_slug ?? "";
  const status: VisaStatus = VISA_BY_COUNTRY[slug] ?? "visa_required";
  return {
    status,
    label: status === "visa_free" ? "Без визы" : "Нужна виза",
  };
}
