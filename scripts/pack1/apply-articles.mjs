// Запись трёх проверенных статей (Таиланд, Армения, хаб безвиза) в blog_posts.content_md.
// dry-run по умолчанию. Бэкап живой версии перед записью, один PATCH на статью, пауза 300 мс.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
const HOME = os.homedir();
const URL_ = fs.readFileSync(path.join(HOME, ".relocost/supabase_url"), "utf8").trim();
const KEY = fs.readFileSync(path.join(HOME, ".relocost/supabase_service_role_key"), "utf8").trim();
const H = { apikey: KEY, Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" };
const APPLY = process.argv.includes("--apply");
const slugs = ["viza-v-tailand-dlya-rossiyan", "vnzh-armenii-novye-pravila-2026", "bezvisovye-strany-dlya-rossiyan-2026"];
const dir = path.dirname(fileURLToPath(import.meta.url));
for (const slug of slugs) {
  const r = await fetch(`${URL_}/rest/v1/blog_posts?slug=eq.${slug}&select=id,content_md`, { headers: H });
  const [row] = await r.json();
  if (!row) { console.log(slug, "НЕТ В БАЗЕ"); continue; }
  const next = fs.readFileSync(path.join(dir, `new-${slug}.md`), "utf8");
  const orig = fs.readFileSync(path.join(HOME, `.relocost/backups/seo-pack1-orig-${slug}.md`), "utf8");
  const same = row.content_md.trim() === orig.trim();
  console.log(`${slug}: live ${row.content_md.length} симв., new ${next.length}, live==orig: ${same}`);
  if (!APPLY) { await new Promise(r => setTimeout(r, 300)); continue; }
  fs.writeFileSync(path.join(HOME, `.relocost/backups/pack1-articles-live-${slug}-2026-12-01.md`), row.content_md);
  const p = await fetch(`${URL_}/rest/v1/blog_posts?id=eq.${row.id}`, { method: "PATCH", headers: { ...H, Prefer: "return=minimal" }, body: JSON.stringify({ content_md: next.trimEnd() + "\n" }) });
  console.log("  PATCH", p.status);
  await new Promise(r => setTimeout(r, 300));
}
