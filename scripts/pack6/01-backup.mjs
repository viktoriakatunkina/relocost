#!/usr/bin/env node
// Пакет 6, шаг 1: полная копия (все колонки) каждой скрываемой статьи в ~/.relocost/backups/pack6-2026-12-01/<slug>.json.
// Только GET, пачками по 8 slug с паузой 3 с (база хрупкая).
import fs from "node:fs";
import os from "node:os";
const read = (f) => fs.readFileSync(`${os.homedir()}/.relocost/${f}`, "utf8").trim();
const U = read("supabase_url"), K = read("supabase_service_role_key");
const H = { apikey: K, Authorization: `Bearer ${K}` };
const DIR = `${os.homedir()}/.relocost/backups/pack6-2026-12-01`;
fs.mkdirSync(DIR, { recursive: true });
const { toHide } = JSON.parse(fs.readFileSync("scripts/pack6/final-map.json", "utf8"));
const todo = toHide.filter((s) => !fs.existsSync(`${DIR}/${s}.json`));
console.log(`к копированию: ${todo.length} из ${toHide.length}`);
let ok = 0;
for (let i = 0; i < todo.length; i += 8) {
  const part = todo.slice(i, i + 8);
  const q = `slug=in.(${part.map((s) => `"${encodeURIComponent(s)}"`).join(",")})`;
  const r = await fetch(`${U}/rest/v1/blog_posts?select=*&${q}&limit=20`, { headers: H });
  if (!r.ok) { console.log(`ошибка ${r.status} на пачке ${i}`); await new Promise((x) => setTimeout(x, 5000)); i -= 8; continue; }
  for (const row of await r.json()) { fs.writeFileSync(`${DIR}/${row.slug}.json`, JSON.stringify(row)); ok++; }
  await new Promise((x) => setTimeout(x, 3000));
}
const have = toHide.filter((s) => fs.existsSync(`${DIR}/${s}.json`)).length;
console.log(`скопировано в этом запуске: ${ok}; всего файлов для списка: ${have}/${toHide.length}`);
