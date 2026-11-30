#!/usr/bin/env node
// Отчёт по оплатам Relocost — ИСТОЧНИК ИСТИНЫ = таблица purchases в Supabase (не цель Метрики:
// она срабатывает только при возврате с ЮKassa и занижает оплаты, 28.11.2026: БД 6, Метрика 2).
// Только чтение. Ключи — из ~/.relocost/. Почты в вывод попадают в маске.
//
// Запуск:  node scripts/report-payments.mjs [--days 30] [--since 2026-10-14]
import fs from "node:fs";
import os from "node:os";

const arg = (n, d) => { const i = process.argv.indexOf(n); return i > -1 ? process.argv[i + 1] : d; };
const days = Number(arg("--days", 30));
const sinceArg = arg("--since", null);
const read = (f) => fs.readFileSync(`${os.homedir()}/.relocost/${f}`, "utf8").trim();

const SB = read("supabase_url"), KEY = read("supabase_service_role_key"), MTOK = read("yandex_metrika_token");
const since = sinceArg || new Date(Date.now() - days * 86400e3).toISOString().slice(0, 10);

async function sb(path) {
  const r = await fetch(`${SB}/rest/v1/${path}`, { headers: { apikey: KEY, Authorization: `Bearer ${KEY}` } });
  if (!r.ok) throw new Error(`Supabase ${r.status}: ${(await r.text()).slice(0, 200)}`);
  return r.json();
}
const mask = (e = "") => (e ? e.slice(0, 2) + "***" + e.slice(e.indexOf("@")) : "");
// Явно тестовые адреса (не выдумываем: только очевидные паттерны). Остальное — реальные.
const isTest = (e = "") => /@example\.(com|org)$|^test|\+test@|@test\./i.test(e);

// Постранично, с .order() — иначе select режет на 1000 строк и порядок неопределён.
const rows = [];
for (let from = 0; ; from += 500) {
  const page = await sb(`purchases?select=id,city_id,country_slug,package_type,email,amount,status,created_at&created_at=gte.${since}&order=created_at.asc&order=id.asc&limit=500&offset=${from}`);
  rows.push(...page);
  if (page.length < 500) break;
}

const paid = rows.filter((r) => r.status === "paid");
const real = paid.filter((r) => !isTest(r.email));
const byDay = new Map();
for (const r of rows) {
  const d = r.created_at.slice(0, 10);
  const o = byDay.get(d) || { paid: 0, real: 0, pending: 0, failed: 0, sum: 0 };
  if (r.status === "paid") { o.paid++; if (!isTest(r.email)) { o.real++; o.sum += Number(r.amount) || 0; } }
  else if (r.status === "pending") o.pending++;
  else if (r.status === "failed") o.failed++;
  byDay.set(d, o);
}

// Метрика для сравнения (люди, без роботов): клики, отправки формы, «успешная оплата».
async function metrika() {
  const u = new URL("https://api-metrika.yandex.net/stat/v1/data");
  const q = { ids: "109622218", metrics: "ym:s:visits,ym:s:goal601727415reaches,ym:s:goal675829875reaches,ym:s:goal601727416reaches,ym:s:goal675829946reaches",
    dimensions: "ym:s:date", date1: since, date2: "today", filters: "ym:s:isRobot=='No'", sort: "ym:s:date", limit: "400", accuracy: "full" };
  Object.entries(q).forEach(([k, v]) => u.searchParams.set(k, v));
  const r = await fetch(u, { headers: { Authorization: `OAuth ${MTOK}` } });
  if (!r.ok) return new Map();
  const j = await r.json();
  return new Map(j.data.map((x) => [x.dimensions[0].name, x.metrics.map(Number)]));
}
const m = await metrika();

console.log(`Оплаты Relocost с ${since} (источник: БД purchases; Метрика — для сравнения, только люди)\n`);
console.log("дата        БД:оплат(реальных) pend fail  сумма₽ | Метрика: визиты клик отправка оплата* ошибка");
for (const [d, o] of [...byDay.entries()].sort()) {
  const mm = m.get(d) || [];
  console.log(`${d}  ${String(o.paid).padStart(4)}(${String(o.real).padStart(2)})        ${String(o.pending).padStart(3)} ${String(o.failed).padStart(4)}  ${String(o.sum).padStart(6)} |   ${mm.map((x) => String(x).padStart(6)).join(" ")}`);
}
const buyers = new Map();
for (const r of real) buyers.set(r.email.toLowerCase(), (buyers.get(r.email.toLowerCase()) || 0) + 1);
const revenue = real.reduce((s, r) => s + (Number(r.amount) || 0), 0);
console.log(`\nИтого: paid ${paid.length}, из них реальных ${real.length}; уникальных покупателей ${buyers.size}; сумма ${revenue} ₽ брутто.`);
console.log(`pending ${rows.filter((r) => r.status === "pending").length}, failed ${rows.filter((r) => r.status === "failed").length}.`);
const multi = [...buyers.entries()].filter(([, n]) => n >= 3);
if (multi.length) console.log(`Внимание: покупатели с 3+ оплатами (искажают картину): ${multi.map(([e, n]) => `${mask(e)} ×${n}`).join(", ")}`);
console.log("\n* «оплата» в Метрике = цель 601727416, срабатывает только при возврате с ЮKassa → занижает. Верить колонке БД.");
console.log("Тестовыми считаются только явные адреса (example.com, test@…); остальные — смотри глазами, возможны свои тесты.");
