// Аудит cities.flight_from_moscow на устаревшие данные (авиасообщение).
// Выгружает все 238 городов в JSON для анализа.
// Запуск: node scripts/audit-flight-from-moscow-2026-11-20.mjs
import { createClient } from "@supabase/supabase-js";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const SB_URL = fs.readFileSync(path.join(os.homedir(), ".relocost/supabase_url"), "utf8").trim();
const SB_KEY = fs.readFileSync(path.join(os.homedir(), ".relocost/supabase_service_role_key"), "utf8").trim();
const sb = createClient(SB_URL, SB_KEY, { auth: { persistSession: false } });

let all = [];
let from = 0;
const pageSize = 1000;
while (true) {
  const { data, error } = await sb
    .from("cities")
    .select("id, slug, name_ru, name_en, country_ru, country_slug, flight_from_moscow")
    .range(from, from + pageSize - 1)
    .order("id", { ascending: true });
  if (error) { console.error(error); process.exit(1); }
  all = all.concat(data);
  if (data.length < pageSize) break;
  from += pageSize;
}
console.log("TOTAL:", all.length);
fs.writeFileSync(
  "/private/tmp/claude-501/-Users-viktoriadimark/7cc9059d-467f-41f1-b2ea-ed28c09919f9/scratchpad/cities-flights.json",
  JSON.stringify(all, null, 2)
);
