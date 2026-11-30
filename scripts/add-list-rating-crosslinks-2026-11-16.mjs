// Точечная вставка контекстных ссылок на /list/* и /rating в тело 4
// топовых по трафику статей блога (аудит перелинковки /list, 2026-11-16).
// Узкие point-запросы по конкретным slug, НЕ select * по blog_posts.
// Бэкап снят отдельно в scripts/backup-list-rating-crosslinks-2026-11-16.mjs
// -> ~/.relocost/backups/list-rating-crosslinks-backup-2026-11-16.json
import fs from "fs";
import os from "os";
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = fs.readFileSync(os.homedir() + "/.relocost/supabase_service_role_key", "utf8").trim();
const supabase = createClient(url, key);

const EDITS = [
  {
    slug: "top-10-stran-dlya-relokatsii-2026",
    replacements: [
      [
        "- Без визы живут в Армении и Казахстане неограниченно долго\n- Самая дешёвая жизнь: Узбекистан, Кыргызстан, Беларусь",
        "- Без визы живут в [Армении и Казахстане](/list/bezvizovye) неограниченно долго\n- Самая дешёвая жизнь: [Узбекистан, Кыргызстан, Беларусь](/list/samye-deshevye)",
      ],
      [
        "Начните сравнение конкретных городов на [Relocost](/).",
        "Начните сравнение конкретных городов на [Relocost](/) — или сразу смотрите [полный рейтинг 240+ городов](/rating).",
      ],
    ],
  },
  {
    slug: "almaty-vs-astana-2026",
    replacements: [
      [
        "Регистрацию по месту пребывания принимающая сторона (хозяин жилья) обязана оформить в течение 3 рабочих дней после въезда.",
        "Регистрацию по месту пребывания принимающая сторона (хозяин жилья) обязана оформить в течение 3 рабочих дней после въезда. Казахстан — не единственный такой вариант, смотрите [полный список безвизовых стран для россиян](/list/bezvizovye).",
      ],
      [
        "Если Вы рассматриваете другие варианты — посмотрите на [Ереван](/city/yerevan) и [Тбилиси](/city/tbilisi): там своя специфика с банками и визовым режимом.",
        "Если Вы рассматриваете другие варианты — посмотрите на [Ереван](/city/yerevan) и [Тбилиси](/city/tbilisi): там своя специфика с банками и визовым режимом. А если бюджет — главный критерий, смотрите [подборку самых дешёвых городов](/list/samye-deshevye).",
      ],
    ],
  },
  {
    slug: "minsk-ili-moskva-2026",
    replacements: [
      [
        "Разница сохраняется и для пары, и для семьи с ребёнком. Точный расчёт — на [странице Минска](/city/minsk).",
        "Разница сохраняется и для пары, и для семьи с ребёнком. Точный расчёт — на [странице Минска](/city/minsk). Города дешевле Минска — в [подборке самых доступных направлений](/list/samye-deshevye).",
      ],
      [
        "Регистрация занимает один день. Отдельная льготная ставка 9% доступна резидентам Парка высоких технологий — но этот статус требует наличия ВНЖ у иностранца, то есть не оформляется сразу по приезде.",
        "Регистрация занимает один день. Отдельная льготная ставка 9% доступна резидентам Парка высоких технологий — но этот статус требует наличия ВНЖ у иностранца, то есть не оформляется сразу по приезде.\n\n---\n\nХотите увидеть, как Минск и Москва выглядят на фоне остальных 240+ городов? Смотрите [полный рейтинг для переезда](/rating).",
      ],
    ],
  },
  {
    slug: "tailand-vs-vietnam",
    replacements: [
      [
        "Пхукет (особенно Патонг) дороже Бангкока на 20–30% по аренде. Зато это море, пляжи и туристическая инфраструктура. Бангкок — лучший общественный транспорт и развлечения. Чиангмай — бюджетнее обоих.",
        "Пхукет (особенно Патонг) дороже Бангкока на 20–30% по аренде. Зато это море, пляжи и туристическая инфраструктура. Бангкок — лучший общественный транспорт и развлечения. Чиангмай — бюджетнее обоих.\n\nЕсли ищете не конкретно Таиланд или Вьетнам, а любой тёплый безвизовый вариант на зиму — смотрите [подборку для зимовки](/list/dlya-zimovki).",
      ],
    ],
  },
];

const dryRun = process.argv.includes("--dry-run");

for (const { slug, replacements } of EDITS) {
  const { data, error } = await supabase
    .from("blog_posts")
    .select("content_md")
    .eq("slug", slug)
    .maybeSingle();
  if (error || !data) {
    console.error(slug, "FETCH FAILED", error);
    continue;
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
  if (!ok) continue;

  if (dryRun) {
    console.log(slug, "OK (dry-run) — new length", content.length, "old length", data.content_md.length);
    continue;
  }

  const { error: updErr } = await supabase
    .from("blog_posts")
    .update({ content_md: content })
    .eq("slug", slug);
  if (updErr) {
    console.error(slug, "UPDATE FAILED", updErr);
  } else {
    console.log(slug, "UPDATED — new length", content.length, "old length", data.content_md.length);
  }
}
