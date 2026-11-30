// Консолидация каннибализации блога, волна 2026-11-16 (аудит 60-дневного
// органического трафика Яндекс.Метрики нашел 2 прямых дубля в партии статей,
// опубликованных 11-12 ноября): перед архивацией проигравших переносим
// уникальный факт из budapesht-stoimost-zhizni-2026 в stoimost-zhizni-v-budapeshte-2027
// (режим KATA для фрилансеров/ИП — его не было в статье-победителе), и
// переписываем внутреннюю ссылку на пенсионерскую статью на её нового
// "победителя" после второй пары дублей этой же волны (budapesht-pensionery-1100-euro
// -> budapesht-pensionery-meditsina-byudzhet), чтобы не создавать лишний хоп
// редиректа на собственной странице.
//
// Запуск: node scripts/nov16-dedup-budapest-tashkent/01-merge-winner-content.mjs [--apply]
import { createClient } from "@supabase/supabase-js";
import fs from "node:fs";
import os from "node:os";

const H = os.homedir();
const sb = createClient(
  fs.readFileSync(`${H}/.relocost/supabase_url`, "utf8").trim(),
  fs.readFileSync(`${H}/.relocost/supabase_service_role_key`, "utf8").trim(),
  { auth: { persistSession: false } },
);

const APPLY = process.argv.includes("--apply");
const SLUG = "stoimost-zhizni-v-budapeshte-2027";

const { data: row, error } = await sb
  .from("blog_posts")
  .select("id,slug,content_md")
  .eq("slug", SLUG)
  .maybeSingle();
if (error || !row) {
  console.error("NOT FOUND / ERROR:", error);
  process.exit(1);
}

let content = row.content_md;

// 1) Факт про KATA (упрощённый налоговый режим для фрилансеров/ИП в Венгрии),
// был в проигравшей budapesht-stoimost-zhizni-2026, в победителе отсутствовал.
const KATA_ANCHOR = "После получения ВНЖ процедура стандартная.";
const KATA_INSERT =
  "После получения ВНЖ процедура стандартная.\n\n" +
  "Общая ставка НДФЛ в Венгрии — 15%, один из самых низких показателей в ЕС. Для фрилансеров и ИП есть упрощённый налоговый режим KATA — фиксированный платёж около 25 000 форинтов (≈6 400 ₽) в месяц при годовом доходе до 18 млн форинтов (≈47 000 €).";

if (!content.includes("KATA")) {
  if (!content.includes(KATA_ANCHOR)) {
    console.error("ABORT: KATA anchor not found, content may have changed since audit");
    process.exit(1);
  }
  content = content.replace(KATA_ANCHOR, KATA_INSERT);
} else {
  console.log("KATA mention already present, skipping insert");
}

// 2) Внутренняя ссылка на будущего проигравшего пенсионерской пары —
// меняем на slug победителя этой пары, чтобы не плодить лишний редирект-хоп.
const OLD_LINK = "/blog/budapesht-pensionery-1100-euro";
const NEW_LINK = "/blog/budapesht-pensionery-meditsina-byudzhet";
const occurrences = content.split(OLD_LINK).length - 1;
content = content.split(OLD_LINK).join(NEW_LINK);

console.log(`Content length: ${row.content_md.length} -> ${content.length}`);
console.log(`Link occurrences replaced: ${occurrences}`);
console.log(`KATA insert applied: ${content.includes("KATA")}`);

if (APPLY) {
  const { error: upErr } = await sb
    .from("blog_posts")
    .update({ content_md: content })
    .eq("id", row.id);
  if (upErr) {
    console.error("UPDATE FAILED:", upErr);
    process.exit(1);
  }
  console.log("APPLIED OK");
} else {
  console.log("Dry-run, ничего не применено. Запустите с --apply.");
}
