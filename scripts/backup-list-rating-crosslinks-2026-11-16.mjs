import fs from "fs";
import os from "os";
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = fs.readFileSync(os.homedir() + "/.relocost/supabase_service_role_key", "utf8").trim();
const supabase = createClient(url, key);

const slugs = [
  "top-10-stran-dlya-relokatsii-2026",
  "almaty-vs-astana-2026",
  "minsk-ili-moskva-2026",
  "tailand-vs-vietnam",
];

const { data, error } = await supabase
  .from("blog_posts")
  .select("slug, content_md")
  .in("slug", slugs);

if (error) {
  console.error(error);
  process.exit(1);
}

const backupDir = os.homedir() + "/.relocost/backups";
fs.mkdirSync(backupDir, { recursive: true });
const backupPath = backupDir + "/list-rating-crosslinks-backup-2026-11-16.json";
fs.writeFileSync(backupPath, JSON.stringify(data, null, 2));
console.log(
  "backed up",
  data.map((d) => d.slug),
  "->",
  backupPath,
);
