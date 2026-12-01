#!/usr/bin/env node
// Пакет 6 (консолидация блога, 01.12.2026). Шаг 0: сборка ЕДИНОЙ карты редиректов из пяти планов
// (it-po-stranam, nalogi-rezidentstvo, nomad-vizy, reytingi-stran, vizy-klastery) минус записи,
// отклонённые независимой проверкой, плюс проверка по БД (только GET) и по существующей карте
// config/blog-redirects.json: цели опубликованы, нет цепочек и петель, ключи опубликованы.
// Ничего не пишет в БД и в config. Результат: scripts/pack6/final-map.json + отчёт в консоль.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const PLANS_DIR = "/Users/viktoriadimark/Desktop/Работа/Клод/Бизнес-проекты/Relocost.ru/досье/консолидация-блога-2026-12-01";
const PLANS = ["it-po-stranam", "nalogi-rezidentstvo", "nomad-vizy", "reytingi-stran", "vizy-klastery"];
// Отклонено независимой проверкой (разные интенты, конфликты планов, зависимость от решений):
const REJECTED = new Set([
  "meksika-gvadalakhara-nomad-it-2026", "meksika-mehiko-playa-del-karmen-it-2026",
  "kibr-limasol-it-pereezd-2026", "kipr-limassol-non-dom-it-2026",
  "ispaniya-barselona-digital-nomad-visa-2026", "ispaniya-barcelona-IT-autonomo-2026", "nalogovoe-rezidentstvo-kochevnik-2026",
  "serbiya-otkryt-ooo-vnzh-2026", "kuda-pereekhat-iz-rossii-bez-vizy-2026", "tailand-ltr-viza-it-2026",
  "kak-podat-na-vnzh-v-portugal-vnj-2026", "portugal-lissabon-d7-visa-nhr-2026",
]);
const read = (f) => fs.readFileSync(`${os.homedir()}/.relocost/${f}`, "utf8").trim();
const U = read("supabase_url"), K = read("supabase_service_role_key");
const H = { apikey: K, Authorization: `Bearer ${K}` };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const existing = JSON.parse(fs.readFileSync("config/blog-redirects.json", "utf8")).redirects;
const planned = new Map(); // from -> {to, cluster}
for (const p of PLANS) {
  const j = JSON.parse(fs.readFileSync(path.join(PLANS_DIR, `${p}-план.json`), "utf8"));
  for (const a of j.actions || []) {
    if (a.type !== "redirect" && a.type !== "repoint") continue;
    if (REJECTED.has(a.from)) continue;
    if (planned.has(a.from) && planned.get(a.from).to !== a.to) console.log(`! конфликт целей для ${a.from}: ${planned.get(a.from).to} (${planned.get(a.from).cluster}) vs ${a.to} (${p})`);
    planned.set(a.from, { to: a.to, cluster: p, type: a.type });
  }
}
console.log(`из планов: ${planned.size} записей (минус ${REJECTED.size} отклонённых)`);

// Полная карта = существующая + новая; новая перекрывает старую по ключу (repoint/retarget).
const full = new Map(Object.entries(existing));
for (const [from, v] of planned) full.set(from, v.to);
// Замыкание: цель, сама являющаяся ключом, заменяется финальной; петли — ошибка.
const resolve = (s) => { const seen = new Set([s]); let cur = full.get(s); while (full.has(cur)) { if (seen.has(cur)) return null; seen.add(cur); cur = full.get(cur); } return cur; };
const finalMap = new Map(); const loops = [];
for (const k of full.keys()) { const t = resolve(k); if (t === null) loops.push(k); else finalMap.set(k, t); }
if (loops.length) { console.log("ПЕТЛИ:", loops); process.exit(1); }

// Что изменилось относительно существующей карты
const changes = [];
for (const [k, t] of finalMap) if (existing[k] !== t) changes.push([k, t, planned.has(k) ? planned.get(k).cluster : "re-chain"]);
console.log(`новых/изменённых записей: ${changes.length} (из них пере-цепочка существующих ключей: ${changes.filter((c) => c[2] === "re-chain").length})`);

// Проверка по БД: цели опубликованы; ключи из планов опубликованы сейчас (чтобы было что скрывать)
const targets = [...new Set(changes.map((c) => c[1]))];
const froms = changes.filter((c) => planned.has(c[0])).map((c) => c[0]);
async function pubStatus(slugs) {
  const out = new Map();
  for (let i = 0; i < slugs.length; i += 40) {
    const part = slugs.slice(i, i + 40);
    const q = `slug=in.(${part.map((s) => `"${encodeURIComponent(s)}"`).join(",")})`;
    const r = await fetch(`${U}/rest/v1/blog_posts?select=slug,published,tag&${q}&limit=100`, { headers: H });
    if (!r.ok) throw new Error(`Supabase ${r.status}`);
    for (const x of await r.json()) out.set(x.slug, x);
    await sleep(2000);
  }
  return out;
}
const tStat = await pubStatus(targets);
const badTargets = targets.filter((t) => !tStat.get(t) || tStat.get(t).published !== true);
console.log(`целей: ${targets.length}, неопубликованных или отсутствующих: ${badTargets.length}`, badTargets.slice(0, 20));
const fStat = await pubStatus(froms);
const notPub = froms.filter((f) => !fStat.get(f));
const alreadyHidden = froms.filter((f) => fStat.get(f) && fStat.get(f).published !== true);
console.log(`ключей к скрытию: ${froms.length}; нет в базе: ${notPub.length}; уже скрыты: ${alreadyHidden.length}`);
const toHide = froms.filter((f) => fStat.get(f)?.published === true);
// победитель не должен быть скрываемым
const winnerHidden = targets.filter((t) => finalMap.has(t));
console.log(`целей, являющихся ключами (должно быть 0): ${winnerHidden.length}`);

fs.writeFileSync("scripts/pack6/final-map.json", JSON.stringify({ changes, toHide, badTargets, notPub, alreadyHidden }, null, 1));
console.log(`к скрытию (published=true): ${toHide.length}; файл scripts/pack6/final-map.json`);
const byCluster = {}; for (const f of toHide) byCluster[planned.get(f).cluster] = (byCluster[planned.get(f).cluster] || 0) + 1;
console.log("по кластерам:", byCluster);
