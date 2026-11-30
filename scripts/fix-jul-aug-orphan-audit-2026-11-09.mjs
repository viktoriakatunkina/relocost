/**
 * ЗАДАЧА #jul-aug-no-organic-audit (2026-11-09)
 *
 * По итогам аудита статей блога июль-август 2026 без органического трафика
 * (2-8 ноя, счётчик Метрики 109622218) найдено 2 явных технических дефекта
 * (не вкусовщина, не дубли — отдельный список дублей передан Виктории
 * на согласование, здесь НЕ трогаем):
 *
 * 1. zhizn-s-detmi-v-dubai-2026 — city_id и country_slug были NULL, хотя
 *    статья про конкретный город (Дубай, ОАЭ). Из-за этого статья НИКОГДА
 *    не могла попасть в блок «Читайте также» на /city/dubai и /country/uae
 *    (getPostsForCity/getPostsForCountry в lib/blog.ts матчат по этим полям).
 *    Плюс seo_title был обрублен на полуслове ("...бюджет семьи из" без
 *    "3 человека") — выглядит как баг, не стиль.
 *
 * 2. tbilisi-s-rebenkom-opyt-it-spetsialista — city_id/country_slug у этой
 *    статьи были верными (Тбилиси/Georgia), фиксим только seo_title — тоже
 *    обрублен на полуслове ("...IT-специалиста, бюджет" без суммы).
 *
 * Запуск:
 *   node scripts/fix-jul-aug-orphan-audit-2026-11-09.mjs            # dry-run
 *   node scripts/fix-jul-aug-orphan-audit-2026-11-09.mjs --apply    # применить
 */
import { createClient } from "@supabase/supabase-js";
import fs from "node:fs";
import os from "node:os";

const H = os.homedir();
const sb = createClient(
  fs.readFileSync(`${H}/.relocost/supabase_url`, "utf8").trim(),
  fs.readFileSync(`${H}/.relocost/supabase_service_role_key`, "utf8").trim(),
  { auth: { persistSession: false } }
);

const APPLY = process.argv.includes("--apply");

const FIXES = [
  {
    slug: "zhizn-s-detmi-v-dubai-2026",
    update: {
      city_id: "7f132813-1bb3-443d-b3dd-767792e2b89a", // Дубай, cities.slug=dubai
      country_slug: "uae",
      seo_title: "Жизнь с детьми в Дубае 2026: школы, сады, бюджет семьи",
    },
  },
  {
    slug: "tbilisi-s-rebenkom-opyt-it-spetsialista",
    update: {
      seo_title: "Тбилиси с ребенком: опыт IT-специалиста, €900 в месяц",
    },
  },
];

const backup = [];
for (const fix of FIXES) {
  const { data: before, error } = await sb
    .from("blog_posts")
    .select("slug,city_id,country_slug,seo_title")
    .eq("slug", fix.slug)
    .maybeSingle();
  if (error || !before) {
    console.error("NOT FOUND / ERROR:", fix.slug, error);
    continue;
  }
  backup.push(before);
  console.log(`\n=== ${fix.slug} ===`);
  console.log("BEFORE:", JSON.stringify(before));
  console.log("UPDATE TO:", JSON.stringify(fix.update));
  if (APPLY) {
    const { error: upErr } = await sb.from("blog_posts").update(fix.update).eq("slug", fix.slug);
    if (upErr) console.error("UPDATE FAILED:", upErr);
    else console.log("APPLIED OK");
  }
}

fs.writeFileSync(
  `${H}/.relocost/jul-aug-orphan-audit-backup-2026-11-09.json`,
  JSON.stringify(backup, null, 2),
);
console.log(`\n${APPLY ? "Применено" : "Dry-run, ничего не применено"}. Бэкап: ~/.relocost/jul-aug-orphan-audit-backup-2026-11-09.json`);
