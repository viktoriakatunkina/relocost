// Волна дедупликации 2026-11-16 (часть 2) — unpublish 5 проигравших после
// того, как уникальные факты перенесены в победителей (см. 01/02/03-merge-*.mjs
// и config/blog-redirects.json -> _comment_nov_wave2_dedup_2026_11_16).
//
// Запуск: node scripts/nov16-dedup-wave2/04-unpublish-losers.mjs --dry-run
//         node scripts/nov16-dedup-wave2/04-unpublish-losers.mjs --apply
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

const loserSlugs = [
  "kak-otkryt-ip-ili-kompaniyu-za-rubezhom-2026",
  "otkryt-ip-ooo-za-rubezhom-2026",
  "stoimost-zhizni-v-evrope-sravnenie-2026",
  "top-10-stran-dlya-pereezda-2026-reyting",
  "top-10-stran-dlya-relokatsii-2026",
];
console.log(`Loser slugs (this wave only) to unpublish: ${loserSlugs.length}`);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const lookupRes = await fetch(
  `${SB_URL}/rest/v1/blog_posts?slug=in.(${loserSlugs.join(",")})&select=id,slug,published`,
  { headers },
);
const lookupRows = await lookupRes.json();
const idBySlug = new Map(lookupRows.map((r) => [r.slug, r.id]));

const missing = loserSlugs.filter((s) => !idBySlug.has(s));
if (missing.length) {
  console.error(`ABORT: ${missing.length} loser slugs not found in DB (deleted?):`, missing);
  process.exit(1);
}

const alreadyUnpublished = lookupRows.filter((r) => !r.published).map((r) => r.slug);
if (alreadyUnpublished.length) {
  console.log("Already unpublished (will be skipped as no-op by PATCH):", alreadyUnpublished);
}

const DRY_RUN = !process.argv.includes("--apply");
console.log(DRY_RUN ? "DRY RUN — no writes" : "LIVE — will PATCH published=false");

if (DRY_RUN) {
  console.log(`[dry] would update ${loserSlugs.length} rows total. Запустите с --apply.`);
  process.exit(0);
}

const ids = loserSlugs.map((s) => idBySlug.get(s));
const patchRes = await fetch(`${SB_URL}/rest/v1/blog_posts?id=in.(${ids.join(",")})`, {
  method: "PATCH",
  headers,
  body: JSON.stringify({ published: false }),
});
if (!patchRes.ok) {
  console.error("PATCH FAILED:", await patchRes.text());
  process.exit(1);
}
const updated = await patchRes.json();
console.log(`Total updated: ${updated.length}/${loserSlugs.length}`);
await sleep(100);
