// Консолидация каннибализации блога, волна 2026-11-16 — см. _comment_nov_wave_dedup_2026_11_16
// в config/blog-redirects.json. ОТЛИЧИЕ от паттерна предыдущих этапов (которые идемпотентно
// перечитывали ВЕСЬ redirects-объект): при попытке так и сделать здесь скрипт упёрся в 14
// ПРЕДСУЩЕСТВУЮЩИХ битых ключей в redirects (омоглиф-слаги, судя по всему уже удалённые из
// blog_posts в более поздней волне, но не убранные из json) + 1 длинный "_comment_wave2_..."
// текст, записанный по ошибке КАК КЛЮЧ ВНУТРИ "redirects" (а не рядом с ним, как остальные
// _comment_* в этом файле) — это отдельная, не связанная с текущей задачей проблема гигиены
// данных, вынесена в отчёт, не чинится этим скриптом. Чтобы не блокироваться на ней, здесь
// жёстко прописан именно список 3 новых loser-slug'ов этой волны, а не весь объект.
//
// Запуск: node scripts/nov16-dedup-budapest-tashkent/02-unpublish-losers.mjs --dry-run
//         node scripts/nov16-dedup-budapest-tashkent/02-unpublish-losers.mjs --apply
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
  "budapesht-stoimost-zhizni-2026",
  "budapesht-pensionery-1100-euro",
  "almaty-ili-tashkent-2026",
];
console.log(`Loser slugs (this wave only) to unpublish: ${loserSlugs.length}`);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function chunk(arr, n) {
  const out = [];
  for (let i = 0; i < arr.length; i += n) out.push(arr.slice(i, i + n));
  return out;
}

async function fetchWithRetry(url, opts, retries = 3, backoffMs = 2000) {
  for (let attempt = 1; attempt <= retries; attempt++) {
    const res = await fetch(url, opts);
    if (res.ok) return res;
    const body = await res.text();
    console.error(`  attempt ${attempt}/${retries} failed: ${res.status} ${body}`);
    if (attempt < retries) await sleep(backoffMs * attempt);
    else throw new Error(`Giving up after ${retries} attempts: ${res.status} ${body}`);
  }
}

const idBySlug = new Map();
const lookupChunks = chunk(loserSlugs, 25);
for (let i = 0; i < lookupChunks.length; i++) {
  const c = lookupChunks[i];
  const res = await fetchWithRetry(
    `${SB_URL}/rest/v1/blog_posts?slug=in.(${c.join(",")})&select=id,slug`,
    { headers },
  );
  const rows = await res.json();
  for (const r of rows) idBySlug.set(r.slug, r.id);
  if ((i + 1) % 10 === 0 || i === lookupChunks.length - 1) {
    console.log(`Lookup chunk ${i + 1}/${lookupChunks.length}`);
  }
  await sleep(300);
}

const missing = loserSlugs.filter((s) => !idBySlug.has(s));
if (missing.length) {
  console.error(`ABORT: ${missing.length} loser slugs not found in DB (deleted?):`, missing);
  process.exit(1);
}

const DRY_RUN = !process.argv.includes("--apply");
console.log(DRY_RUN ? "DRY RUN — no writes" : "LIVE — will PATCH published=false");

const batches = chunk(loserSlugs, 20);
let totalUpdated = 0;
for (let i = 0; i < batches.length; i++) {
  const batchSlugs = batches[i];
  const ids = batchSlugs.map((s) => idBySlug.get(s));
  if (DRY_RUN) {
    continue;
  }
  const res = await fetchWithRetry(`${SB_URL}/rest/v1/blog_posts?id=in.(${ids.join(",")})`, {
    method: "PATCH",
    headers,
    body: JSON.stringify({ published: false }),
  });
  const rows = await res.json();
  totalUpdated += rows.length;
  if ((i + 1) % 10 === 0 || i === batches.length - 1) {
    console.log(`Batch ${i + 1}/${batches.length}: cumulative updated ${totalUpdated}`);
  }
  await sleep(300);
}

if (DRY_RUN) {
  console.log(`[dry] would update ${loserSlugs.length} rows total. Запустите с --apply.`);
} else {
  console.log(`\nTotal updated: ${totalUpdated}/${loserSlugs.length}`);
}
