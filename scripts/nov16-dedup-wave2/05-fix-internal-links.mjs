// Волна дедупликации 2026-11-16 (часть 2) — перенаправляем внутренние ссылки
// на проигравшую статью top-10-stran-dlya-relokatsii-2026 (теперь unpublished)
// на нового победителя reyting-stran-dlya-pereezda-iz-rossii-2027, чтобы на
// живых страницах не оставалось ссылок на снятую с публикации статью (даже
// если 301-редирект их всё равно спасёт технически — лучше не плодить лишний
// хоп на собственных страницах, как в прошлых волнах).
//
// Остальные 4 проигравших этой волны не имели входящих внутренних ссылок
// (точечная проверка ilike по "/blog/<slug>" на момент аудита).
//
// Запуск: node scripts/nov16-dedup-wave2/05-fix-internal-links.mjs [--apply]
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
const OLD_LINK = "/blog/top-10-stran-dlya-relokatsii-2026";
const NEW_LINK = "/blog/reyting-stran-dlya-pereezda-iz-rossii-2027";

// Только опубликованные статьи — unpublished (tbilisi-ili-yerevan-2026) не
// рендерится, править её внутреннюю ссылку не обязательно.
const targetSlugs = ["dubai-ili-abu-dhabi-2026", "prague-vs-budapest", "dubai-ili-istanbul-2026"];

const res = await fetch(
  `${SB_URL}/rest/v1/blog_posts?slug=in.(${targetSlugs.join(",")})&select=id,slug,content_md,published`,
  { headers },
);
const rows = await res.json();
if (rows.length !== targetSlugs.length) {
  console.error(`ABORT: expected ${targetSlugs.length} rows, got ${rows.length}`);
  process.exit(1);
}

for (const row of rows) {
  const occurrences = row.content_md.split(OLD_LINK).length - 1;
  if (occurrences === 0) {
    console.log(`${row.slug}: no occurrences of old link, skipping`);
    continue;
  }
  const newContent = row.content_md.split(OLD_LINK).join(NEW_LINK);
  console.log(`${row.slug}: ${occurrences} occurrence(s) to replace`);

  if (!APPLY) continue;

  const patchRes = await fetch(`${SB_URL}/rest/v1/blog_posts?id=eq.${row.id}`, {
    method: "PATCH",
    headers,
    body: JSON.stringify({ content_md: newContent }),
  });
  if (!patchRes.ok) {
    console.error(`PATCH FAILED for ${row.slug}:`, await patchRes.text());
    process.exit(1);
  }
  console.log(`${row.slug}: updated`);
}

if (!APPLY) {
  console.log("[dry-run] no writes. Запустите с --apply.");
}
