// Волна дедупликации 2026-11-16 (часть 2), группа 3: "Топ стран для переезда/
// релокации" — 3 статьи. Новый победитель — reyting-stran-dlya-pereezda-iz-rossii-2027
// (новейшая, 16931 симв., учитывает визу Черногории с 1 ноября 2026 и платное ETA
// Казахстана). Проигравшие: top-10-stran-dlya-pereezda-2026-reyting (тонкая
// таблица, 0 визитов) и top-10-stran-dlya-relokatsii-2026 (10819 симв., бывший
// топ-перформер приоритетного кластера "статистика/тренды" по CLAUDE.md, ~25
// визитов/60д) — их топ-10 почти идентичен новому победителю (та же методология,
// Черногория просто уже выбыла), но кое-что уникальное у них всё же есть:
//
//   1) Афилиат-блок "Полезные сервисы для переезда" (страховка Cherehapa) —
//      есть в top-10-stran-dlya-relokatsii-2026 и в 185 других опубликованных
//      статьях блога (устоявшийся паттерн монетизации), но отсутствовал у
//      нового победителя. Переносим в стандартной формулировке, которая
//      используется везде на сайте (не в авторской формулировке проигравшего).
//   2) Четыре направления вне десятки, упомянутые в тонкой таблице
//      (top-10-stran-dlya-pereezda-2026-reyting): Вьетнам (Дананг), Колумбия
//      (Медельин), Испания (Валенсия) — и Кыргызстан, упомянутый в обеих
//      проигравших статьях как "дешевле Узбекистана, но не в рейтинге".
//      Ни один из них не входит в десятку победителя — добавляем отдельным
//      коротким разделом, не трогая саму десятку.
//   3) Практический совет по Узбекистану из top-10-stran-dlya-relokatsii-2026
//      ("лучше иметь армянский или казахстанский счёт для международных
//      переводов") — отсутствовал у победителя.
//
// ВАЖНО: параллельно другой агент мог встроить inline-калькулятор (маркер
// ```calc\ncity: <slug>\n``` — см. components/blog/InlineCityCalculator.tsx)
// в content_md этой же статьи как часть топ-20 трафиковых статей блога. Этот
// скрипт делает СВЕЖИЙ SELECT прямо перед PATCH (не переиспользует кэш) и
// ABORT'ится, если после его собственных текстовых замен маркер не находится
// в итоговом тексте там, где он был в свежепрочитанном оригинале — то есть
// гарантированно не затирает его, независимо от того, успел ли тот агент
// дойти до этой статьи до или после этого запуска.
//
// Запуск: node scripts/nov16-dedup-wave2/03-merge-group3-top-countries.mjs [--apply]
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
const SLUG = "reyting-stran-dlya-pereezda-iz-rossii-2027";

// Свежий SELECT — именно сейчас, не из более раннего кэша/контекста.
const res = await fetch(`${SB_URL}/rest/v1/blog_posts?slug=eq.${SLUG}&select=id,slug,content_md`, {
  headers,
});
const rows = await res.json();
if (!rows.length) {
  console.error("NOT FOUND:", SLUG);
  process.exit(1);
}
const row = rows[0];
const original = row.content_md;
let content = original;

const CALC_MARKER_RE = /```calc[\s\S]*?```/;
const hadCalcMarker = CALC_MARKER_RE.test(original);
console.log(
  hadCalcMarker
    ? "Calc-widget marker FOUND in fresh content_md — will be preserved."
    : "No calc-widget marker in fresh content_md (expected — this slug wasn't in the top-20 traffic backfill list).",
);

// 1) Афилиат-блок Cherehapa, стандартная формулировка с сайта, перед "Читайте также".
const CHEREHAPA_BLOCK =
  "## Полезные сервисы для переезда\n\n" +
  "- **Страховка:** [Cherehapa](https://cherehapa.ru/?partner=13006&utm_source=relocost&utm_medium=referral) — сравнение 30+ страховщиков, полис за 5 минут, от 1 000 ₽/мес\n\n" +
  "---\n\n";

const READ_ALSO_ANCHOR = "## Читайте также";

if (!content.includes("cherehapa.ru")) {
  if (!content.includes(READ_ALSO_ANCHOR)) {
    console.error("ABORT: '## Читайте также' anchor not found");
    process.exit(1);
  }
  content = content.replace(READ_ALSO_ANCHOR, CHEREHAPA_BLOCK + READ_ALSO_ANCHOR);
} else {
  console.log("Cherehapa block already present, skipping insert");
}

// 2) Направления вне десятки — новый раздел перед "Как выбрать свою страну".
const OTHER_DESTINATIONS_SECTION =
  "## Другие популярные направления, не вошедшие в десятку\n\n" +
  "Рейтинг выше — не исчерпывающий список всех стран, куда переезжают россияне, а десятка с лучшим балансом простоты, цены и легализации по методике Relocost. Отдельно стоит знать про:\n\n" +
  "- **Вьетнам (Дананг).** Один из самых дешевых вариантов в Юго-Восточной Азии — аренда от 200 $, безвиз до 90 дней, развитая инфраструктура для удаленщиков на побережье.\n" +
  "- **Колумбия (Медельин).** Digital Nomad Visa на 2 года, мягкий климат («вечная весна»), но виза обязательна — безвизового режима для россиян нет.\n" +
  "- **Испания (Валенсия).** Закон Бекхэма — фиксированная ставка НДФЛ 24% на 4 года для переехавших специалистов, лучший климат в Евросоюзе, но нужен шенген/виза, прямого безвиза нет.\n" +
  "- **Кыргызстан.** Не входит в десятку из-за меньшего объема данных Relocost по городу, но по общим оценкам стоимость жизни там ниже даже Узбекистана — кандидат на отдельный разбор, если спрос подтвердится.\n\n" +
  "---\n\n";

const HOW_TO_CHOOSE_ANCHOR = "## Как выбрать свою страну";

if (!content.includes("## Другие популярные направления, не вошедшие в десятку")) {
  if (!content.includes(HOW_TO_CHOOSE_ANCHOR)) {
    console.error("ABORT: '## Как выбрать свою страну' anchor not found");
    process.exit(1);
  }
  content = content.replace(HOW_TO_CHOOSE_ANCHOR, OTHER_DESTINATIONS_SECTION + HOW_TO_CHOOSE_ANCHOR);
} else {
  console.log("'Другие популярные направления' already present, skipping insert");
}

// 3) Практический совет по банкам Узбекистана.
const UZ_BANK_ANCHOR =
  "- **Банки:** Kapitalbank, Ipotekabank — работают, но международные переводы через SWIFT ограничены сильнее, чем в Казахстане или Армении.";
const UZ_BANK_REPLACEMENT =
  "- **Банки:** Kapitalbank, Ipotekabank — работают, но международные переводы через SWIFT ограничены сильнее, чем в Казахстане или Армении. Для международных платежей многие дополнительно держат счет в Армении или Казахстане.";

if (!content.includes("дополнительно держат счет в Армении или Казахстане")) {
  if (!content.includes(UZ_BANK_ANCHOR)) {
    console.error("ABORT: Uzbekistan banks anchor not found");
    process.exit(1);
  }
  content = content.replace(UZ_BANK_ANCHOR, UZ_BANK_REPLACEMENT);
} else {
  console.log("Uzbekistan banks tip already present, skipping");
}

// Финальная защита: если в свежем оригинале БЫЛ маркер калькулятора, он
// обязан быть и в итоговом тексте после всех наших замен.
if (hadCalcMarker && !CALC_MARKER_RE.test(content)) {
  console.error("ABORT: calc-widget marker was present in fresh content_md but is missing after merge — refusing to write.");
  process.exit(1);
}

if (content === original) {
  console.log("No changes needed — content already up to date.");
  process.exit(0);
}

console.log(`Content length: ${original.length} -> ${content.length}`);

if (!APPLY) {
  console.log("[dry-run] no writes. Запустите с --apply.");
  process.exit(0);
}

// Повторная свежая проверка непосредственно перед PATCH — защита от гонки,
// если другой агент записал маркер МЕЖДУ нашим SELECT выше и этим PATCH.
const recheckRes = await fetch(
  `${SB_URL}/rest/v1/blog_posts?slug=eq.${SLUG}&select=content_md`,
  { headers },
);
const recheckRows = await recheckRes.json();
const liveNow = recheckRows[0]?.content_md ?? "";
if (liveNow !== original) {
  console.error(
    "ABORT: content_md changed in Supabase between our read and this write (race with another process). Re-run this script to pick up the new base.",
  );
  process.exit(1);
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
