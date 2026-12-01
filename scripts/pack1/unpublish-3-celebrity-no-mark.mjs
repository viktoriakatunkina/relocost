// ============================================================
// Relocost.ru — R-03: снять с публикации (published=false, ОБРАТИМО) статьи про знаменитостей,
// где в тексте НЕТ ни плашки, ни утвердительного упоминания статуса «иностранный агент / иноагент»
// (и нет прямого отрицания). Список определяется скриптом по тексту
// (по аудиту ожидаются: makarevich, poperechnyy, pugacheva-i-galkin — сверить с выводом).
// Ничего не удаляет и не публикует. Возврат: UPDATE blog_posts SET published=true WHERE slug=… (бэкап в ~/.relocost/backups).
//
// Запуск:
//   node scripts/pack1/unpublish-3-celebrity-no-mark.mjs           # dry-run (по умолчанию)
//   node scripts/pack1/unpublish-3-celebrity-no-mark.mjs --apply   # published=false (бэкап + проверка «не изменилось»)
// ============================================================
import { APPLY, modeBanner, fetchBySlugs, guardedPatch } from "./_lib.mjs";

import { CELEBRITY_SLUGS as SLUGS, classifyAgentStatus } from "./_celebrity.mjs";
const EXPECTED = ["gde-zhivet-makarevich-2026", "gde-zhivet-poperechnyy-2026", "gde-zhivut-pugacheva-i-galkin-2026"];

console.log(modeBanner());
const found = await fetchBySlugs(SLUGS, "id,slug,published,content_md");
const targets = [], skipped = [];
for (const { slug, row } of found) {
  if (!row) { skipped.push([slug, "не найдена"]); continue; }
  const st = classifyAgentStatus(row.content_md);
  if (st.level === "PLAQUE" || st.level === "MENTION_ONLY") { skipped.push([slug, `статус иноагента в тексте есть (${st.level}) — не трогаем (плашку/правку решает юрист)`]); continue; }
  if (st.level === "DENIED_IN_TEXT") { skipped.push([slug, "в тексте прямо сказано, что НЕ иноагент — пометка не требуется; сверить по реестру Минюста"]); continue; }
  if (!row.published) { skipped.push([slug, "уже published=false"]); continue; }
  targets.push(row);
}
console.log(`\nК снятию с публикации (нет пометки, published=true): ${targets.length}`);
for (const t of targets) console.log(`  published: true → false  ${t.slug}`);
console.log(`\nПропущено: ${skipped.length}`);
for (const [s, why] of skipped) console.log(`  - ${s}: ${why}`);
const unexpected = targets.map((t) => t.slug).filter((s) => !EXPECTED.includes(s));
const missing = EXPECTED.filter((s) => !targets.some((t) => t.slug === s));
if (unexpected.length || missing.length)
  console.log(`\nВНИМАНИЕ: расхождение с аудитом. Неожиданно в списке: ${unexpected.join(", ") || "—"}; ожидалось, но не в списке: ${missing.join(", ") || "—"}`);
else console.log("\nСписок совпадает с аудитом (makarevich, poperechnyy, pugacheva-i-galkin).");

if (!APPLY) { console.log("\nDRY-RUN завершён, в базу ничего не записано."); process.exit(0); }
let ok = 0, fail = 0;
for (const t of targets) {
  const r = await guardedPatch({ backupName: `unpublish-${t.slug}`, row: t, patch: { published: false }, guardField: "content_md" });
  if (r.ok) ok++; else { fail++; console.log(`  ПРОПУСК ${t.slug}: ${r.reason}`); }
}
console.log(`\nAPPLY: снято ${ok}, не снято ${fail}`);
