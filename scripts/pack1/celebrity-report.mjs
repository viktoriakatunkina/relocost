// ============================================================
// Relocost.ru — R-03 (SEO-аудит 2026-11-30): ОТЧЁТ по 10 статьям «Где живет [знаменитость]».
// Только чтение. Для каждой: есть ли пометка «иностранный агент/иноагент», где она стоит
// (начало/внутри), published, попадает ли в sitemap, число слов.
// sitemap-правило (app/sitemap.ts): published = true И tag !== «города» (регистрозависимо).
//
// Запуск: node scripts/pack1/celebrity-report.mjs
// ============================================================
import { fetchBySlugs } from "./_lib.mjs";
import { CELEBRITY_SLUGS, classifyAgentStatus, wordCount } from "./_celebrity.mjs";

const LABELS = {
  PLAQUE: "ЕСТЬ формальная плашка",
  MENTION_ONLY: "плашки НЕТ; статус упомянут в тексте (утвердительно)",
  DENIED_IN_TEXT: "плашки НЕТ; в тексте сказано, что НЕ иноагент (проверить по реестру Минюста)",
  NONE: "НЕТ ни плашки, ни упоминания статуса",
};
const found = await fetchBySlugs(CELEBRITY_SLUGS, "id,slug,title,tag,published,content_md");
console.log("R-03: отчёт по статьям про знаменитостей (только чтение, ничего не пишется)");
console.log("sitemap-правило (app/sitemap.ts): published=true И tag != «города».\n");
const tally = {};
for (const { slug, row } of found) {
  if (!row) { console.log(`${slug}: НЕ НАЙДЕНА в blog_posts`); continue; }
  const st = classifyAgentStatus(row.content_md);
  tally[st.level] = (tally[st.level] || 0) + 1;
  const inSitemap = row.published && row.tag !== "города";
  console.log(
    `${slug}\n  заголовок: ${row.title}\n  пометка: ${LABELS[st.level]}\n  published: ${row.published} | tag: ${row.tag} | в sitemap: ${inSitemap ? "да" : "нет"} | слов: ${wordCount(row.content_md)}` +
      (st.snippet ? `\n  первое упоминание (поз. ${st.firstMentionAt}): …${st.snippet}…` : ""),
  );
}
console.log("\nИтого по уровням:", JSON.stringify(tally));
