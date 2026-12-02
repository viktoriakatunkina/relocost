#!/usr/bin/env node
// Применение ПРОВЕРЕННЫХ правок content_md (исправления устаревших налоговых/визовых данных, 01.12.2026).
// Вход: досье/исправления-ymyl-2026-12-01/<группа>-правки.json (предложения агента-редактора) и
//       <группа>-проверено.json (вердикты независимого проверяющего: approve | edit (fixed_replace) | reject).
// Применяются только approve и edit. find должен встречаться в живом content_md РОВНО один раз, иначе правка пропускается.
// Перед записью — копия статьи в ~/.relocost/backups/ymyl-2026-12-01/<slug>.md; запись только если content_md не изменился с момента чтения.
// Запуск: node scripts/ymyl/apply-verified-edits.mjs [--apply] [--group <ключ>]
import fs from "node:fs";
import os from "node:os";
const di = process.argv.indexOf("--dir");
const DIR = di > -1 ? process.argv[di + 1] : "/Users/viktoriadimark/Desktop/Работа/Клод/Бизнес-проекты/Relocost.ru/досье/исправления-ymyl-2026-12-01";
const read = (f) => fs.readFileSync(`${os.homedir()}/.relocost/${f}`, "utf8").trim();
const U = read("supabase_url"), K = read("supabase_service_role_key");
const H = { apikey: K, Authorization: `Bearer ${K}` };
const APPLY = process.argv.includes("--apply");
const gi = process.argv.indexOf("--group"); const ONLY = gi > -1 ? process.argv[gi + 1] : null;
const BK = `${os.homedir()}/.relocost/backups/ymyl-${di > -1 ? DIR.split("/").pop() : "2026-12-01"}`; fs.mkdirSync(BK, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const groups = fs.readdirSync(DIR).filter((f) => f.endsWith("-проверено.json")).map((f) => f.replace("-проверено.json", "")).filter((g) => !ONLY || g === ONLY);
console.log(APPLY ? "РЕЖИМ APPLY" : "DRY-RUN", "группы:", groups.join(", "));
let totalApplied = 0, totalSkipped = 0, articlesChanged = 0;
for (const g of groups) {
  const edits = JSON.parse(fs.readFileSync(`${DIR}/${g}-правки.json`, "utf8"));
  const checked = JSON.parse(fs.readFileSync(`${DIR}/${g}-проверено.json`, "utf8"));
  const verdict = new Map((checked.verdicts || []).map((v) => [`${v.slug}::${v.id}`, v]));
  for (const art of edits.articles || []) {
    const wanted = [];
    for (const e of art.edits || []) {
      // В группах из одной статьи проверяющий иногда не пишет slug в вердикте — ищем по id.
      const v = verdict.get(`${art.slug}::${e.id}`) || ((edits.articles || []).length === 1 ? verdict.get(`undefined::${e.id}`) : undefined);
      if (!v || v.verdict === "reject") continue;
      wanted.push({ id: e.id, find: e.find, replace: v.verdict === "edit" && v.fixed_replace ? v.fixed_replace : e.replace, reason: e.reason });
    }
    if (!wanted.length) { console.log(`  ${art.slug}: нет одобренных правок`); continue; }
    const r = await fetch(`${U}/rest/v1/blog_posts?select=id,slug,content_md,published&slug=eq.${encodeURIComponent(art.slug)}`, { headers: H });
    const [row] = await r.json(); await sleep(2000);
    if (!row) { console.log(`  ${art.slug}: НЕТ В БАЗЕ`); continue; }
    if (!row.published) { console.log(`  ${art.slug}: не опубликована, пропуск`); continue; }
    let md = row.content_md, applied = 0, skipped = [];
    for (const w of wanted) {
      // Идемпотентность: правка «find → find + добавка» при повторном запуске иначе добавила бы текст второй раз.
      if (md.includes(w.replace) && w.replace.includes(w.find)) { skipped.push(`${w.id} (уже применена)`); continue; }
      const n = md.split(w.find).length - 1;
      if (n !== 1) { skipped.push(`${w.id} (find встречается ${n} раз)`); continue; }
      md = md.replace(w.find, () => w.replace); applied++;
    }
    console.log(`  ${art.slug}: применено ${applied}/${wanted.length}${skipped.length ? "; пропущено: " + skipped.join("; ") : ""}`);
    totalApplied += applied; totalSkipped += skipped.length;
    if (!applied || !APPLY) continue;
    const yo = (t) => (t.match(/ё/gi) || []).length;
    if (yo(md) > yo(row.content_md)) console.log(`   ! правки добавили «ё» (${yo(row.content_md)} → ${yo(md)}) — проверить`);
    fs.writeFileSync(`${BK}/${art.slug}.md`, row.content_md);
    // запись только если контент не изменился
    const chk = await (await fetch(`${U}/rest/v1/blog_posts?select=content_md&id=eq.${row.id}`, { headers: H })).json();
    if (chk[0].content_md !== row.content_md) { console.log("   ! content_md изменился с момента чтения — пропуск"); continue; }
    const p = await fetch(`${U}/rest/v1/blog_posts?id=eq.${row.id}`, { method: "PATCH", headers: { ...H, "Content-Type": "application/json", Prefer: "return=minimal" }, body: JSON.stringify({ content_md: md }) });
    console.log(`   PATCH ${p.status}`); if (p.ok) articlesChanged++; await sleep(2500);
  }
}
console.log(`\nИтого: применено правок ${totalApplied}, пропущено ${totalSkipped}, статей записано ${articlesChanged}${APPLY ? "" : " (dry-run)"}`);
