#!/usr/bin/env node
// Пакет 6, шаг 3 (ПОСЛЕ деплоя карты редиректов!): published=false у статей из scripts/pack6/final-map.json (toHide).
// Идемпотентно. Пачками по 15 slug с паузой 3 с. Тексты уже сохранены (01-backup.mjs).
import fs from "node:fs";
import os from "node:os";
const read = (f) => fs.readFileSync(`${os.homedir()}/.relocost/${f}`, "utf8").trim();
const U = read("supabase_url"), K = read("supabase_service_role_key");
const H = { apikey: K, Authorization: `Bearer ${K}`, "Content-Type": "application/json", Prefer: "return=minimal" };
const { toHide } = JSON.parse(fs.readFileSync("scripts/pack6/final-map.json", "utf8"));
const DRY = process.argv.includes("--dry-run");
console.log(`к скрытию: ${toHide.length}${DRY ? " [DRY RUN]" : ""}`);
let done = 0;
for (let i = 0; i < toHide.length; i += 15) {
  const part = toHide.slice(i, i + 15);
  if (DRY) { done += part.length; continue; }
  const q = `slug=in.(${part.map((s) => `"${encodeURIComponent(s)}"`).join(",")})`;
  const r = await fetch(`${U}/rest/v1/blog_posts?${q}`, { method: "PATCH", headers: H, body: JSON.stringify({ published: false }) });
  if (!r.ok) { console.log(`ошибка ${r.status} на пачке ${i}: ${(await r.text()).slice(0, 150)}`); await new Promise((x) => setTimeout(x, 5000)); i -= 15; continue; }
  done += part.length;
  await new Promise((x) => setTimeout(x, 3000));
}
console.log(`скрыто: ${done}`);
