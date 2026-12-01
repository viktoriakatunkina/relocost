#!/usr/bin/env node
// R-28 (SEO-аудит 2026-11-30): после деплоя статьи вне 200 предсобранных и
// часть /compare рендерятся при первом заходе (x-nextjs-cache: MISS, TTFB 1-1,3 с,
// выбросы 11-15 с), и краулер, пришедший сразу после деплоя, ловит холодные
// страницы. Скрипт неспешно обходит sitemap и прогревает ISR-кеш.
//
// База хрупкая (Supabase Nano), поэтому по умолчанию 2 запроса в секунду и
// автостоп: если подряд 5 ответов 5xx или медленнее 8 с — прекращаем.
// Порядок: главная и хабы, города, страны, сравнения, потом блог и новости.
//
// Запуск:  node scripts/warm-sitemap.mjs [--rps 2] [--limit 0] [--base https://relocost.ru] [--only city,compare]
// Без записи в БД, только GET.
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > -1 ? process.argv[i + 1] : d; };
const BASE = arg("--base", "https://relocost.ru").replace(/\/$/, "");
const RPS = Math.max(0.2, Number(arg("--rps", 2)));
const LIMIT = Number(arg("--limit", 0));
const ONLY = (arg("--only", "") || "").split(",").filter(Boolean);

const xml = await (await fetch(`${BASE}/sitemap.xml`)).text();
let urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
const rank = (u) => {
  const p = new URL(u).pathname;
  if (p === "/") return 0;
  if (p.startsWith("/city/")) return 1;
  if (p.startsWith("/country/")) return 2;
  if (p.startsWith("/compare")) return 3;
  if (p.startsWith("/blog/")) return 5;
  if (p.startsWith("/news/")) return 6;
  return 4;
};
urls.sort((a, b) => rank(a) - rank(b));
if (ONLY.length) urls = urls.filter((u) => ONLY.some((k) => new URL(u).pathname.startsWith(`/${k}`)));
if (LIMIT) urls = urls.slice(0, LIMIT);

const stats = { hit: 0, miss: 0, stale: 0, other: 0, err: 0, slow: 0, maxMs: 0 };
let bad = 0;
const gap = 1000 / RPS;
console.log(`Прогрев ${urls.length} URL, ${RPS} запр/с (${Math.round((urls.length / RPS) / 60)} мин)`);
for (let i = 0; i < urls.length; i++) {
  const t0 = Date.now();
  let status = 0, cache = "";
  try {
    const r = await fetch(urls[i].replace(/^https?:\/\/[^/]+/, BASE), { signal: AbortSignal.timeout(30000), redirect: "manual" });
    status = r.status; cache = (r.headers.get("x-nextjs-cache") || "").toUpperCase();
    await r.arrayBuffer();
  } catch { status = 0; }
  const ms = Date.now() - t0;
  stats.maxMs = Math.max(stats.maxMs, ms);
  if (status === 0 || status >= 500) stats.err++;
  else if (cache === "HIT") stats.hit++; else if (cache === "MISS") stats.miss++; else if (cache === "STALE") stats.stale++; else stats.other++;
  if (ms > 8000) stats.slow++;
  bad = status === 0 || status >= 500 || ms > 8000 ? bad + 1 : 0;
  if (bad >= 5) { console.log(`СТОП на ${i + 1}: 5 подряд ошибок/медленных ответов, база перегружена`); break; }
  if ((i + 1) % 200 === 0) console.log(`${i + 1}/${urls.length}`, JSON.stringify(stats));
  const wait = gap - (Date.now() - t0);
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
}
console.log("Итого:", JSON.stringify(stats));
