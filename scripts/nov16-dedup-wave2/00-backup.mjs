// Бэкап полного состояния (id, slug, title, published, content_md) для всех строк,
// которые будет трогать волна консолидации 2026-11-16 (часть 2): 3 группы дублей
// найденные широким сканом ранее тем же днём (ИП/компания за рубежом, стоимость
// жизни в Европе, топ стран для переезда/релокации) — согласовано Викторией.
//
// Запуск: node scripts/nov16-dedup-wave2/00-backup.mjs
import fs from "node:fs";
import os from "node:os";

const HOME = os.homedir();
const SB_URL = fs.readFileSync(`${HOME}/.relocost/supabase_url`, "utf8").trim();
const SB_KEY = fs.readFileSync(`${HOME}/.relocost/supabase_service_role_key`, "utf8").trim();
const headers = { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}` };

const groups = {
  group1_ip_abroad: [
    "kak-otkryt-ip-ili-kompaniyu-za-rubezhom-2026", // loser (старый победитель прошлой волны)
    "kak-otkryt-ip-za-granitsey-2026", // winner
    "otkryt-ip-ooo-za-rubezhom-2026", // loser
  ],
  group2_europe_cost: [
    "stoimost-zhizni-v-evrope-2026-tablitsa", // winner
    "stoimost-zhizni-v-evrope-sravnenie-2026", // loser
  ],
  group3_top_countries: [
    "top-10-stran-dlya-pereezda-2026-reyting", // loser
    "top-10-stran-dlya-relokatsii-2026", // loser (бывший топ-перформер)
    "reyting-stran-dlya-pereezda-iz-rossii-2027", // winner
  ],
};

const out = {};
for (const [group, slugs] of Object.entries(groups)) {
  const res = await fetch(
    `${SB_URL}/rest/v1/blog_posts?slug=in.(${slugs.join(",")})&select=id,slug,title,published,content_md`,
    { headers },
  );
  const rows = await res.json();
  if (rows.length !== slugs.length) {
    console.error(`ABORT group ${group}: expected ${slugs.length} rows, got ${rows.length}`);
    process.exit(1);
  }
  out[group] = rows;
  console.log(`${group}: backed up ${rows.length} rows`);
}

const stamp = new Date().toISOString().replace(/[:.]/g, "-");
const path = `${HOME}/.relocost/backups/nov16-wave2-dedup-backup-${stamp}.json`;
fs.writeFileSync(path, JSON.stringify(out, null, 2));
console.log(`\nBackup written: ${path}`);
