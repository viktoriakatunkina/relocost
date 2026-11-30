// Волна дедупликации 2026-11-16 (часть 2), группа 1: "Как открыть ИП/компанию
// за рубежом" — смена победителя прошлой волны (этап 4, см. _comment_cluster_dedup_stage4_2026
// в config/blog-redirects.json), где победителем ошибочно числилась самая тонкая
// из трёх статей (kak-otkryt-ip-ili-kompaniyu-za-rubezhom-2026, только таблицы,
// 0 визитов). Новый победитель — kak-otkryt-ip-za-granitsey-2026 (прозаический
// гайд, 5 визитов/60д, заметно полнее). Перед unpublish двух проигравших переносим
// в победителя уникальные факты, которых там не было:
//   1) Эстония (e-Residency) и Казахстан как юрисдикции — были в обоих проигравших,
//      отсутствовали у победителя.
//   2) Точная цифра корпоративного налога ОАЭ (9% с 2023 года на прибыль свыше
//      375 000 AED) — у победителя была только расплывчатая формулировка.
//   3) Предупреждение о КИК (контролируемая иностранная компания) для тех, кто
//      остаётся налоговым резидентом РФ — отсутствовало у победителя полностью,
//      это самостоятельный важный факт (не было ни у одного из проигравших тоже
//      буквально, но подразумевалось первым проигравшим через факт регистрации
//      ИП и обязана быть подчёркнута явно — решение автора при переносе).
//
// Запуск: node scripts/nov16-dedup-wave2/01-merge-group1-ip.mjs [--apply]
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
const SLUG = "kak-otkryt-ip-za-granitsey-2026";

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

// 1) Добавляем Эстонию и Казахстан в список юрисдикций.
const JURIS_ANCHOR = "**ОАЭ.** Free zone компании с нулевым корпоративным налогом до определенного порога прибыли. Дорого на старте, но статусно и удобно для крупных оборотов.";
const JURIS_REPLACEMENT =
  "**ОАЭ.** Free zone компании с нулевым корпоративным налогом до определенного порога прибыли — с 2023 года в стране действует корпоративный налог 9% на прибыль свыше 375 000 AED (примерно 102 000 $), ниже этого порога ставка остается 0%. Дорого на старте, но статусно и удобно для крупных оборотов.\n\n" +
  "**Эстония.** Цифровое резидентство (e-Residency, около 100–120 €) позволяет открыть классическое OÜ (аналог ООО) полностью онлайн, без визита в страну. Прибыль, которая остается в бизнесе, не облагается налогом совсем — 0%, ставка 20% возникает только при выплате дивидендов. Подходит тем, кто хочет работать в юрисдикции ЕС: главная сложность на практике — банк, большинство традиционных эстонских банков не открывают счета нерезидентам по e-Residency, поэтому обычно используют Wise Business или Revolut Business.\n\n" +
  "**Казахстан.** Упрощенный режим для ИП — 3% с оборота, выше определенного порога ставки растут. Регистрация через портал eGov.kz занимает от одного до трех дней. Удобно для тех, кто работает преимущественно с клиентами из СНГ и уже живет в Казахстане.";

if (!content.includes("Эстония") && !content.includes("Казахстан")) {
  if (!content.includes(JURIS_ANCHOR)) {
    console.error("ABORT: jurisdictions anchor not found, content may have changed since audit");
    process.exit(1);
  }
  content = content.replace(JURIS_ANCHOR, JURIS_REPLACEMENT);
} else {
  console.log("Эстония/Казахстан already mentioned, skipping jurisdictions insert");
}

// 2) Обновляем сравнительную таблицу — добавляем строки Эстония и Казахстан,
// уточняем строку ОАЭ.
const TABLE_ANCHOR =
  "| ОАЭ (free zone) | 0% до порога прибыли | высокий | средняя | крупные обороты |";
const TABLE_REPLACEMENT =
  "| ОАЭ (free zone) | 0% до 375 000 AED прибыли, далее 9% | высокий | средняя | крупные обороты |\n" +
  "| Эстония (e-Residency) | 0% реинвест / 20% на дивиденды | низкий (~100–120 €) | средняя (аутсорс ~50–150 €/мес) | EU-клиенты, SaaS |\n" +
  "| Казахстан | 3% с оборота (упрощенка) | низкий | простая | клиенты из СНГ |";

if (!content.includes("Эстония (e-Residency) | 0%")) {
  if (!content.includes(TABLE_ANCHOR)) {
    console.error("ABORT: comparison table anchor not found");
    process.exit(1);
  }
  content = content.replace(TABLE_ANCHOR, TABLE_REPLACEMENT);
} else {
  console.log("Comparison table already updated, skipping");
}

// 3) Предупреждение о КИК для тех, кто остаётся налоговым резидентом РФ.
const CFC_ANCHOR =
  "Наконец, статус ИП или владельца компании часто сам по себе становится основанием для ВНЖ. В ряде стран предпринимательская активность — это понятный и проверенный путь легализации пребывания.";
const CFC_INSERT =
  CFC_ANCHOR +
  "\n\nОтдельно предупреждение для тех, кто продолжает оставаться налоговым резидентом России (проводит в стране более 183 дней в году): иностранная компания с Вашим участием формально становится контролируемой иностранной компанией (КИК) — о ней нужно уведомлять российскую налоговую, а в ряде случаев платить налог на нераспределенную прибыль уже в России. Этот момент часто упускают при выборе юрисдикции, хотя именно он определяет, даст ли регистрация ИП за рубежом реальную налоговую экономию, если Вы формально остаётесь резидентом РФ.";

if (!content.includes("контролируемой иностранной компанией")) {
  if (!content.includes(CFC_ANCHOR)) {
    console.error("ABORT: CFC anchor not found");
    process.exit(1);
  }
  content = content.replace(CFC_ANCHOR, CFC_INSERT);
} else {
  console.log("CFC warning already present, skipping");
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
