// ============================================================
// Relocost.ru — R-31 (SEO-аудит 2026-11-30): битые и редиректные внутренние ссылки в content_md.
//
// Источники правды (без HTTP-запросов к проду):
//   • slug существующих ОПУБЛИКОВАННЫХ статей — из той же выборки blog_posts;
//   • карта редиректов блога — config/blog-redirects.json ("redirects": старый → новый), цепочки
//     A→B→C раскрываются до конечной цели (с защитой от циклов);
//   • города — таблица cities; страны — cities.country_slug; подборки — lib/lists.ts;
//   • /city/chiangmai → /city/chiang-mai (next.config.mjs), /list/razvedka-pered-pereezdom (proxy.ts);
//   • /compare/a-vs-b с a > b (по правилу proxy.ts) — 308 на /compare/b-vs-a.
//
// Что делает:
//   1. Читает blog_posts постранично (select id,slug,content_md,published; .order('id'); по 200; пауза 300 мс).
//   2. Для ОПУБЛИКОВАННЫХ статей находит внутренние ссылки ](...) и href="..." (относительные и
//      абсолютные https://relocost.ru/...; локаль-префиксы /en /uz сохраняются; #якорь и ?query сохраняются).
//   3. Устаревшие slug заменяет на конечную цель редиректа (только /blog/<slug>, /city/<slug>, /list/<slug>, /compare/<пара>).
//   4. Битые ссылки без цели НЕ правит — пишет в scripts/pack1/broken-links-needs-decision.txt
//      (с кандидатами по сходству slug — только подсказка, не автозамена).
//
// Запуск:
//   node scripts/pack1/fix-internal-links.mjs            # dry-run (по умолчанию)
//   node scripts/pack1/fix-internal-links.mjs --apply    # запись (бэкап + проверка «не изменилось»)
// ============================================================
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { APPLY, modeBanner, fetchAllPosts, fetchCities, guardedPatch } from "./_lib.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "../..");

// ---------- карты ----------
const blogRedirects = JSON.parse(fs.readFileSync(path.join(ROOT, "config/blog-redirects.json"), "utf8")).redirects;
const proxySrc = fs.readFileSync(path.join(ROOT, "proxy.ts"), "utf8");
const listRedirects = new Map(
  [...proxySrc.matchAll(/\[\s*"([^"]+)"\s*,\s*"(\/blog\/[^"]+)"\s*\]/g)].map((m) => [m[1], m[2]]),
);
const listSlugs = new Set(
  [...fs.readFileSync(path.join(ROOT, "lib/lists.ts"), "utf8").matchAll(/^\s{4}slug:\s*"([^"]+)"/gm)].map((m) => m[1]),
);
const CITY_REDIRECTS = new Map([["chiangmai", "chiang-mai"]]); // next.config.mjs redirects()
const STATIC_PATHS = new Set(["", "search", "countries", "rating", "quiz", "about", "contacts", "checklist", "match", "tariffs", "favorites", "news", "project", "offer", "privacy"]);

function resolveBlogRedirect(slug) {
  const seen = new Set();
  let cur = slug, hops = 0;
  while (Object.prototype.hasOwnProperty.call(blogRedirects, cur)) {
    if (seen.has(cur)) return { final: null, hops, cycle: true };
    seen.add(cur);
    cur = blogRedirects[cur];
    hops++;
    if (hops > 20) return { final: null, hops, cycle: true };
  }
  return { final: cur, hops, cycle: false };
}

console.log(modeBanner());
console.log("Читаю blog_posts (постранично, последовательно)…");
const posts = await fetchAllPosts("id,slug,content_md,published");
const cities = await fetchCities();
const publishedSlugs = new Set(posts.filter((p) => p.published).map((p) => p.slug));
const allSlugs = new Set(posts.map((p) => p.slug));
const citySlugs = new Set(cities.map((c) => c.slug));
const countrySlugs = new Set(cities.map((c) => c.country_slug).filter(Boolean));
console.log(`Статей: ${posts.length} (опубликовано ${publishedSlugs.size}); городов: ${citySlugs.size}; стран: ${countrySlugs.size}; подборок: ${listSlugs.size}; редиректов блога: ${Object.keys(blogRedirects).length}`);

// ---------- разбор одной ссылки ----------
const LINK_RE = /(\]\(\s*|href=["'])([^)\s"']+)/g;
const HOST_RE = /^https?:\/\/(?:www\.)?relocost\.ru/i;

/** Возвращает { kind: 'ok'|'fix'|'broken'|'skip', newUrl?, reason?, candidates? } */
function analyze(rawUrl) {
  if (!rawUrl.startsWith("/") && !HOST_RE.test(rawUrl)) return { kind: "skip" }; // внешние, mailto, якоря, картинки Supabase
  const host = (rawUrl.match(HOST_RE) || [""])[0];
  let rest = rawUrl.slice(host.length) || "/";
  const tailMatch = rest.match(/([?#].*)$/);
  const tail = tailMatch ? tailMatch[1] : "";
  if (tailMatch) rest = rest.slice(0, rest.length - tail.length);
  const loc = (rest.match(/^\/(en|uz)(?=\/|$)/) || [""])[0];
  let p = rest.slice(loc.length) || "/";
  const trailing = p.length > 1 && p.endsWith("/") ? "/" : "";
  p = p.replace(/\/+$/, "") || "/";
  const segs = p.split("/").filter(Boolean).map((s) => { try { return decodeURIComponent(s); } catch { return s; } });
  const build = (newSegs) => host + loc + "/" + newSegs.join("/") + trailing + tail;
  const [kind0, a, ...more] = segs;

  if (segs.length === 0 || /\.[a-z0-9]{2,5}$/i.test(p)) return { kind: "ok" }; // главная / статика
  if (segs.length === 1 && ["blog", "compare", "list"].includes(kind0)) return { kind: "ok" }; // есть app/[locale]/<раздел>/page.tsx
  if (segs.length === 1 && kind0 === "city") return { kind: "broken", reason: "индекса /city нет (в app/[locale]/city только [slug]) → 404", candidates: ["/search", "/countries"] };
  if (segs.length === 1 && kind0 === "country") return { kind: "broken", reason: "индекса /country нет (в app/[locale]/country только [slug]) → 404", candidates: ["/countries"] };
  if (kind0 === "blog" && a && segs.length === 2) {
    if (a === "page") return { kind: "ok" };
    const { final, cycle } = resolveBlogRedirect(a);
    if (final !== a) {
      if (cycle || !final) return { kind: "broken", reason: "цикл редиректов в blog-redirects.json" };
      // R-11: значение с «/» — полный путь (/city, /country, /compare), а не slug статьи.
      if (final.startsWith("/")) return { kind: "fix", newUrl: host + loc + final + tail, reason: `blog-redirects: ${a} → ${final}` };
      if (!publishedSlugs.has(final)) return { kind: "broken", reason: `редирект ${a} → ${final}, но цель не опубликована/не существует (404 после редиректа)`, candidates: suggest(final) };
      return { kind: "fix", newUrl: build(["blog", final]), reason: `blog-redirects: ${a} → ${final}` };
    }
    if (publishedSlugs.has(a)) return { kind: "ok" };
    return { kind: "broken", reason: allSlugs.has(a) ? "статья существует, но снята с публикации (published=false) → 404" : "статьи с таким slug нет → 404", candidates: suggest(a) };
  }
  if (kind0 === "city" && a) {
    if (CITY_REDIRECTS.has(a)) return { kind: "fix", newUrl: build(["city", CITY_REDIRECTS.get(a), ...more]), reason: `next.config: ${a} → ${CITY_REDIRECTS.get(a)}` };
    if (citySlugs.has(a)) return { kind: "ok" };
    return { kind: "broken", reason: "города с таким slug нет в cities → 404", candidates: suggestFrom(a, citySlugs) };
  }
  if (kind0 === "country" && a) {
    if (countrySlugs.has(a)) return { kind: "ok" };
    return { kind: "broken", reason: "страны с таким slug нет среди cities.country_slug (проверить curl)", candidates: suggestFrom(a, countrySlugs) };
  }
  if (kind0 === "list" && a) {
    if (listRedirects.has(a)) {
      const t = listRedirects.get(a);
      const tSlug = t.replace("/blog/", "");
      if (!publishedSlugs.has(tSlug)) return { kind: "broken", reason: `list-редирект ведёт на ${t}, статьи нет` };
      return { kind: "fix", newUrl: host + loc + t + trailing + tail, reason: `proxy.ts list-редирект: /list/${a} → ${t}` };
    }
    if (listSlugs.has(a)) return { kind: "ok" };
    return { kind: "broken", reason: "подборки с таким slug нет в lib/lists.ts → 404", candidates: suggestFrom(a, listSlugs) };
  }
  if (kind0 === "compare" && a && segs.length === 2) {
    const m = a.match(/^([a-z][a-z-]*)-vs-([a-z][a-z-]*)$/);
    if (m && m[1] !== m[2] && m[1] > m[2]) return { kind: "fix", newUrl: build(["compare", `${m[2]}-vs-${m[1]}`]), reason: "proxy.ts: неканонический порядок пары → 308" };
    return { kind: "ok" }; // существование пары не проверяем (нужна проверка по данным; вне объёма R-31)
  }
  if (segs.length === 1 && STATIC_PATHS.has(kind0)) return { kind: "ok" };
  if (["news", "embed"].includes(kind0)) return { kind: "ok" };
  // /belgrad-ili-budapesht-2026 и т.п. — slug статьи без префикса /blog/
  if (segs.length === 1) {
    const cand = publishedSlugs.has(kind0) || Object.prototype.hasOwnProperty.call(blogRedirects, kind0) ? [`/blog/${kind0}`] : suggest(kind0);
    return { kind: "broken", reason: "корневой путь без /blog/ → 404", candidates: cand };
  }
  return { kind: "ok" }; // прочее не классифицируем
}

// ---------- подсказки по сходству slug (только подсказка, автозамены нет) ----------
const STOP = new Set(["2026", "2025", "dn", "v", "dlya", "i", "na", "po", "pri"]);
const toks = (s) => new Set(s.split("-").filter((t) => t && !STOP.has(t)));
function suggestFrom(slug, set, n = 3) {
  const a = toks(slug);
  const scored = [];
  for (const s of set) {
    const b = toks(s);
    let inter = 0;
    for (const t of a) if (b.has(t)) inter++;
    const j = inter / (a.size + b.size - inter || 1);
    if (j >= 0.34) scored.push([j, s]);
  }
  return scored.sort((x, y) => y[0] - x[0]).slice(0, n).map(([, s]) => s);
}
const suggest = (slug) => suggestFrom(slug, publishedSlugs).map((s) => `/blog/${s}`);

// ---------- основной проход ----------
const toPatch = [];      // {post, newMd, changes:[{from,to,reason}]}
const brokenIdx = new Map(); // url -> {reason, candidates, sources:Set}
let totalLinks = 0;
const published = posts.filter((p) => p.published);
for (const post of published) {
  const changes = [];
  const newMd = (post.content_md || "").replace(LINK_RE, (full, prefix, url) => {
    totalLinks++;
    const r = analyze(url);
    if (r.kind === "fix" && r.newUrl !== url) { changes.push({ from: url, to: r.newUrl, reason: r.reason }); return prefix + r.newUrl; }
    if (r.kind === "broken") {
      const e = brokenIdx.get(url) || { reason: r.reason, candidates: r.candidates || [], sources: new Set() };
      e.sources.add(post.slug);
      brokenIdx.set(url, e);
    }
    return full;
  });
  if (changes.length) toPatch.push({ post, newMd, changes });
}

// ---------- отчёт ----------
const allChanges = toPatch.flatMap((t) => t.changes.map((c) => ({ ...c, slug: t.post.slug })));
const uniq = new Map();
for (const c of allChanges) { const k = c.from + "→" + c.to; if (!uniq.has(k)) uniq.set(k, { ...c, n: 0 }); uniq.get(k).n++; }
console.log(`\nОпубликованных статей просмотрено: ${published.length}; внутренних/внешних ссылок разобрано: ${totalLinks}`);
console.log(`Статей затронуто: ${toPatch.length}; ссылок будет заменено: ${allChanges.length} (уникальных пар «было→стало»: ${uniq.size})`);
console.log(`Битых ссылок без цели (не правятся): ${brokenIdx.size} уникальных URL, в ${new Set([...brokenIdx.values()].flatMap((e) => [...e.sources])).size} статьях`);

console.log("\nПримеры «было → стало» (5):");
for (const c of [...uniq.values()].slice(0, 5)) console.log(`  ${c.from}\n    → ${c.to}   [${c.reason}; вхождений: ${c.n}; пример: ${c.slug}]`);

console.log("\nВсе уникальные замены:");
for (const c of uniq.values()) console.log(`  ${c.from} → ${c.to}  (×${c.n})`);

const brokenLines = [
  `# Битые внутренние ссылки БЕЗ цели редиректа — нужно решение (R-31). Сформировано ${new Date().toISOString().slice(0, 10)}`,
  `# Скрипт эти ссылки НЕ правит. «Кандидаты» — только подсказка по сходству slug, не автозамена.`,
  `# формат: ссылка | причина | кандидаты | статьи-источники`,
  "",
  ...[...brokenIdx.entries()].sort((a, b) => b[1].sources.size - a[1].sources.size).map(
    ([url, e]) => `${url} | ${e.reason} | кандидаты: ${e.candidates.join(", ") || "—"} | статей: ${e.sources.size}: ${[...e.sources].slice(0, 8).join(", ")}${e.sources.size > 8 ? ", …" : ""}`,
  ),
];
fs.writeFileSync(path.join(HERE, "broken-links-needs-decision.txt"), brokenLines.join("\n") + "\n");
console.log(`\nБитые без цели (${brokenIdx.size}) → scripts/pack1/broken-links-needs-decision.txt:`);
for (const l of brokenLines.slice(4)) console.log("  " + l);

const KNOWN = ["/blog/nalogi-ip-pri-pereezde-za-rubezh-2026", "/blog/top-ostrovov-dlya-pereezda-dn-2026", "/blog/praga-dlya-programmistov-2026", "/city/chiangmai"];
console.log("\nПроверка известных ссылок из аудита:");
for (const k of KNOWN) {
  const inFix = [...uniq.values()].filter((c) => c.from.includes(k));
  const inBroken = [...brokenIdx.keys()].filter((u) => u.includes(k));
  console.log(`  ${k}: ${inFix.length ? "будет исправлена → " + inFix.map((c) => c.to).join(", ") : inBroken.length ? "в списке «нужно решение»" : "в опубликованных статьях НЕ найдена (уже исправлена или в unpublished)"}`);
}

if (!APPLY) { console.log("\nDRY-RUN завершён, в базу ничего не записано."); process.exit(0); }
let ok = 0, fail = 0;
for (const t of toPatch) {
  const r = await guardedPatch({ backupName: `links-${t.post.slug}`, row: t.post, patch: { content_md: t.newMd } });
  if (r.ok) ok++; else { fail++; console.log(`  ПРОПУСК ${t.post.slug}: ${r.reason}`); }
}
console.log(`\nAPPLY: записано ${ok}, не записано ${fail}`);
