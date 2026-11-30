// Публикация новой статьи-чек-листа "Пробная поездка перед переездом" —
// слияние подборки /list/razvedka-pered-pereezdom в формат блога (аудит
// /list, 2026-11-16): подборка держала 22 города хардкодом без критерия
// отбора (не как остальные 13 подборок), а сам поисковый термин "разведка
// перед переездом" не похож на реальный запрос — контент ценный, но это
// чек-лист/гайд, а не рейтинг городов.
// Паттерн insert — по образцу scripts/seed-10-articles-analytics-2026.mjs.
import { createClient } from "@supabase/supabase-js";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { fileURLToPath } from "node:url";

const HOME = os.homedir();
const KEY = fs.readFileSync(`${HOME}/.relocost/supabase_service_role_key`, "utf8").trim();
const SUPA_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const sb = createClient(SUPA_URL, KEY, { auth: { persistSession: false } });

const __filename = fileURLToPath(import.meta.url);
const ROOT = path.resolve(path.dirname(__filename), "..");
const slug = "probnaya-poezdka-pered-pereezdom-chek-list-2026";
const filePath = path.join(ROOT, "content", "blog", `${slug}.md`);

function parseFrontmatter(content) {
  const match = content.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!match) throw new Error("No frontmatter found");
  const fm = {};
  for (const line of match[1].split("\n")) {
    const colon = line.indexOf(":");
    if (colon === -1) continue;
    const key = line.slice(0, colon).trim();
    const val = line.slice(colon + 1).trim().replace(/^"(.*)"$/, "$1");
    fm[key] = val;
  }
  const body = match[2].replace(/^#\s+.+\n+/, "").trim();
  return { fm, body };
}

async function run() {
  const { data: existing, error: checkErr } = await sb
    .from("blog_posts")
    .select("id")
    .eq("slug", slug)
    .maybeSingle();
  if (checkErr) {
    console.error("check failed", checkErr);
    process.exit(1);
  }
  if (existing) {
    console.log("skip (already exists):", slug, existing.id);
    return;
  }

  const raw = fs.readFileSync(filePath, "utf8");
  const { fm, body } = parseFrontmatter(raw);

  const row = {
    title: fm.title,
    slug,
    tag: fm.tag ?? "Гайд",
    read_time: parseInt(fm.reading_time ?? "11", 10),
    content_md: body,
    seo_title: fm.title,
    seo_description: fm.description ?? null,
    country_slug: null,
    city_id: null,
    cover_url: fm.cover_url || null,
    cover_unsplash_id: null,
    cover_author_name: null,
    cover_author_url: null,
    published: fm.published !== "false",
    created_at: new Date().toISOString(),
  };

  const dryRun = process.argv.includes("--dry-run");
  if (dryRun) {
    console.log("DRY RUN — would insert:", { ...row, content_md: `[${row.content_md.length} chars]` });
    return;
  }

  const { data, error } = await sb.from("blog_posts").insert(row).select("id, slug").single();
  if (error) {
    console.error("insert failed", error);
    process.exit(1);
  }
  console.log("inserted:", data);
}

run();
