import fs from "fs";
import os from "os";
import { createClient } from "@supabase/supabase-js";

const key = fs.readFileSync(os.homedir() + "/.relocost/supabase_service_role_key", "utf8").trim();
const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, key);

const posts = JSON.parse(fs.readFileSync("/private/tmp/claude-501/-Users-viktoriadimark/7cc9059d-467f-41f1-b2ea-ed28c09919f9/scratchpad/posts.json", "utf8"));
const cityIds = posts.map(p => p.city_id).filter(Boolean);

const { data: cities, error: cErr } = await supabase
  .from("cities")
  .select("*")
  .in("id", cityIds);
if (cErr) { console.error("cities error", cErr); process.exit(1); }

console.log("cities columns:", Object.keys(cities[0]).join(", "));

const { data: prices, error: pErr } = await supabase
  .from("prices")
  .select("*")
  .in("city_id", cityIds);
if (pErr) { console.error("prices error", pErr); process.exit(1); }

console.log("prices columns:", prices.length ? Object.keys(prices[0]).join(", ") : "NONE");
console.log("prices rows count:", prices.length);

fs.writeFileSync("/private/tmp/claude-501/-Users-viktoriadimark/7cc9059d-467f-41f1-b2ea-ed28c09919f9/scratchpad/cities.json", JSON.stringify(cities, null, 2));
fs.writeFileSync("/private/tmp/claude-501/-Users-viktoriadimark/7cc9059d-467f-41f1-b2ea-ed28c09919f9/scratchpad/prices.json", JSON.stringify(prices, null, 2));
console.log("saved");
