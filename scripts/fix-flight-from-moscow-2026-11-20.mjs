// Аудит и фикс cities.flight_from_moscow — устаревшие данные об авиасообщении
// (прямые/непрямые рейсы, оставшиеся с довоенного/довоенного-аэропортового периода).
// См. scripts/audit-flight-from-moscow-2026-11-20.mjs — исходная выгрузка 273 городов.
// Источник списка правок: /private/tmp/.../scratchpad/all-fixes.json (сгенерирован разовым анализом).
// Запуск: node scripts/fix-flight-from-moscow-2026-11-20.mjs
import { createClient } from "@supabase/supabase-js";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const SB_URL = fs.readFileSync(path.join(os.homedir(), ".relocost/supabase_url"), "utf8").trim();
const SB_KEY = fs.readFileSync(path.join(os.homedir(), ".relocost/supabase_service_role_key"), "utf8").trim();
const sb = createClient(SB_URL, SB_KEY, { auth: { persistSession: false } });

const fixesPath = "/private/tmp/claude-501/-Users-viktoriadimark/7cc9059d-467f-41f1-b2ea-ed28c09919f9/scratchpad/all-fixes.json";
const fixes = JSON.parse(fs.readFileSync(fixesPath, "utf8"));

let ok = 0;
let fail = 0;
const results = [];

for (const fix of fixes) {
  // Защита: перед записью перепроверяем, что текущее значение в БД совпадает с ожидаемым "было"
  // (на случай если кто-то правил город параллельно).
  const { data: current, error: readErr } = await sb
    .from("cities")
    .select("flight_from_moscow")
    .eq("slug", fix.slug)
    .single();
  if (readErr) {
    console.error(`[${fix.slug}] READ ERROR:`, readErr.message);
    fail++;
    results.push({ ...fix, status: "read_error", error: readErr.message });
    continue;
  }
  if (current.flight_from_moscow !== fix.old) {
    console.warn(`[${fix.slug}] SKIP: текущее значение отличается от ожидаемого.`);
    console.warn(`   ожидалось: ${fix.old}`);
    console.warn(`   в базе:    ${current.flight_from_moscow}`);
    fail++;
    results.push({ ...fix, status: "mismatch", actual_current: current.flight_from_moscow });
    continue;
  }
  const { error: updErr } = await sb
    .from("cities")
    .update({ flight_from_moscow: fix.new })
    .eq("slug", fix.slug);
  if (updErr) {
    console.error(`[${fix.slug}] UPDATE ERROR:`, updErr.message);
    fail++;
    results.push({ ...fix, status: "update_error", error: updErr.message });
    continue;
  }
  console.log(`[${fix.slug}] OK`);
  ok++;
  results.push({ ...fix, status: "updated" });
}

console.log(`\nГОТОВО: ${ok} обновлено, ${fail} пропущено/ошибка из ${fixes.length}`);

fs.writeFileSync(
  path.join(os.homedir(), ".relocost/backups", `flight-from-moscow-fix-2026-11-20.json`),
  JSON.stringify(results, null, 2)
);
console.log("Бэкап результатов: ~/.relocost/backups/flight-from-moscow-fix-2026-11-20.json");
