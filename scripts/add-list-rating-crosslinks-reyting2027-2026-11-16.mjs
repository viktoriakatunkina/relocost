// Корректирующий скрипт: "top-10-stran-dlya-relokatsii-2026" (куда изначально
// вставлялись ссылки) оказался 308-редиректом на "reyting-stran-dlya-pereezda-
// iz-rossii-2027" — его unpublish-ила параллельная волна дедупа блога тем же
// днём (config/blog-redirects.json, _comment_nov_wave2_dedup_2026_11_16).
// Переносим те же ссылки на /list/bezvizovye, /list/samye-deshevye, /rating
// в живую статью-победителя.
import fs from "fs";
import os from "os";
import { createClient } from "@supabase/supabase-js";

const key = fs.readFileSync(os.homedir() + "/.relocost/supabase_service_role_key", "utf8").trim();
const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, key);

const slug = "reyting-stran-dlya-pereezda-iz-rossii-2027";
const replacements = [
  [
    "Лучший баланс простоты и цены — Армения и Грузия: без визы, работающие банки, низкие налоги для ИП",
    "Лучший баланс простоты и цены — Армения и Грузия: без визы, работающие банки, низкие налоги для ИП — [другие безвизовые страны](/list/bezvizovye)",
  ],
  [
    "Самая дешевая жизнь в рейтинге — Узбекистан (Ташкент, от 32 200 ₽/мес на человека) и Беларусь (Минск, от 47 300 ₽/мес)",
    "Самая дешевая жизнь в рейтинге — Узбекистан (Ташкент, от 32 200 ₽/мес на человека) и Беларусь (Минск, от 47 300 ₽/мес) — [полный список таких городов](/list/samye-deshevye)",
  ],
  [
    "Рассчитайте точный бюджет для своего города в [калькуляторе Relocost](/) — свободный доступ, без регистрации.",
    "Рассчитайте точный бюджет для своего города в [калькуляторе Relocost](/) — свободный доступ, без регистрации. Если нужен общий срез по всем странам сразу — смотрите [полный рейтинг 240+ городов](/rating).",
  ],
];

const dryRun = process.argv.includes("--dry-run");

const { data, error } = await supabase
  .from("blog_posts")
  .select("content_md")
  .eq("slug", slug)
  .maybeSingle();
if (error || !data) {
  console.error(slug, "FETCH FAILED", error);
  process.exit(1);
}
let content = data.content_md;
let ok = true;
for (const [from, to] of replacements) {
  const count = content.split(from).length - 1;
  if (count !== 1) {
    console.error(slug, "SKIP — expected exactly 1 occurrence, found", count, "for:", from.slice(0, 60));
    ok = false;
    continue;
  }
  content = content.replace(from, to);
}
if (!ok) process.exit(1);

if (dryRun) {
  console.log(slug, "OK (dry-run) — new length", content.length, "old length", data.content_md.length);
  process.exit(0);
}

const { error: updErr } = await supabase.from("blog_posts").update({ content_md: content }).eq("slug", slug);
if (updErr) {
  console.error(slug, "UPDATE FAILED", updErr);
} else {
  console.log(slug, "UPDATED — new length", content.length, "old length", data.content_md.length);
}
