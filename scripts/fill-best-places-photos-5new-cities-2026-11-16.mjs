// Заливает фото для best_places (Новосибирск, Владивосток, Марсель,
// Эдинбург, Кордова) в lib/cities-content.ts. Источник: Unsplash Search API
// -> Supabase Storage bucket "photos". Та же механика, что и в прошлых
// волнах (патчит файл регэкспом по name/type/description, а не парсит AST).
//
// ЧАСТИЧНОЕ покрытие в этой волне (7 из 30 мест) — большинство целевых
// запросов по нишевым российским/аргентинским локальным достопримечательностям
// дали 0 релевантных результатов на Unsplash (НОВАТ, Академгородок, Музей
// железнодорожной техники, Манзана Jesuítica, Катедраль-де-Кордова, Парк
// Сармьенто — везде 0 результатов на целевые запросы), оставлены без фото
// осознанно, лучше без фото, чем с неверной картинкой. Марсель и Эдинбург —
// крупные туристические города с хорошим покрытием Unsplash, там фото нашлись
// почти для всех мест.
//
// Подробности по каждому подтвержденному кандидату:
//   Владивосток (1 из 6):
//     - "Токаревская кошка" — запрос "Tokarevsky lighthouse Vladivostok"
//       вернул маяк с подписью, прямо называющей его "Tokarevskaya koshka,
//       Tokarevsky lighthouse" в Приморском крае. id=DmQg5aLTWb8 (Олег Мороз).
//   Марсель (3 из 6):
//     - "Старый порт (Vieux-Port)" — запрос "Marseille Vieux Port harbor"
//       вернул классический вид на марину с лодками и городской застройкой.
//       id=qetNTyxJRcs (Sebastien Devocelle).
//     - "MuCEM" — запрос "MuCEM Marseille museum" вернул вечерний вид на
//       характерный ажурный бетонный фасад музея — подпись прямо называет
//       "Sunset on the Mucem museum". id=gsGRsxJxTCU (Sebastien LE DEROUT).
//     - "Каланки (Calanques)" — запрос "Calanques Marseille" вернул вид на
//       одну из известняковых бухт с подписью "Calanques de Marseille".
//       id=ycvDUNFbe5A (Hugo Vidal).
//   Эдинбург (3 из 6):
//     - "Королевская миля (Royal Mile)" — запрос "Royal Mile Edinburgh"
//       вернул уличную сцену с подписью "The Royal Mile in Edinburgh."
//       id=IkXsGVIWcpk (Wyatt Simpson).
//     - "Эдинбургский замок" — запрос "Edinburgh Castle close up" вернул
//       вид на замок с Принсес-стрит, подпись "Views of Edinburgh Castle...
//       from Princes Street". id=LCOT2KY0hQo (Kate Bielinski).
//     - "Лейт (Leith)" — запрос "Leith Edinburgh waterfront" вернул вид на
//       Шор (The Shore) — набережную с лодками и цветными домами, подпись
//       "Boats moored along a canal in Edinburgh with historic stone
//       buildings". id=FFfKPtUtH9s (Rina Kemppainen).
//   Новосибирск (0 из 6) и Кордова (0 из 6) — без фото в эту волну, см. выше.
//
// Запуск:
//   node scripts/fill-best-places-photos-5new-cities-2026-11-16.mjs
import { createClient } from "@supabase/supabase-js";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";

const H = os.homedir();
const dot = (n) => fs.readFileSync(path.join(H, ".relocost", n), "utf8").trim();
const SUPA_URL = dot("supabase_url");
const sb = createClient(SUPA_URL, dot("supabase_service_role_key"), { auth: { persistSession: false } });
const UNSPLASH = dot("unsplash_access_key");

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FILE = path.join(__dirname, "..", "lib", "cities-content.ts");

const CITY_PHOTOS = {
  vladivostok: [
    ["Токаревская кошка", "DmQg5aLTWb8"],
  ],
  marseille: [
    ["Старый порт (Vieux-Port)", "qetNTyxJRcs"],
    ["MuCEM", "gsGRsxJxTCU"],
    ["Каланки (Calanques)", "ycvDUNFbe5A"],
  ],
  edinburgh: [
    ["Королевская миля (Royal Mile)", "IkXsGVIWcpk"],
    ["Эдинбургский замок", "LCOT2KY0hQo"],
    ["Лейт (Leith)", "FFfKPtUtH9s"],
  ],
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function fetchPhotoById(id) {
  const res = await fetch(`https://api.unsplash.com/photos/${id}`, {
    headers: { Authorization: `Client-ID ${UNSPLASH}` },
  });
  if (res.status === 403) {
    const body = await res.text();
    if (/Rate Limit Exceeded/i.test(body)) throw new Error("RATE_LIMIT");
    throw new Error(`Unsplash 403: ${body}`);
  }
  if (!res.ok) throw new Error(`Unsplash ${res.status}: ${await res.text()}`);
  const p = await res.json();
  return { rawUrl: p.urls.raw, authorName: p.user.name, id: p.id };
}

async function uploadToStorage(key, rawUrl) {
  const imgRes = await fetch(rawUrl + "&w=1200&q=80&fm=jpg");
  const buf = Buffer.from(await imgRes.arrayBuffer());
  const hash = createHash("md5").update(key).digest("hex").slice(0, 16);
  const storagePath = `u/${hash}.jpg`;
  const { error } = await sb.storage.from("photos").upload(storagePath, buf, {
    contentType: "image/jpeg",
    upsert: true,
  });
  if (error) throw error;
  return `${SUPA_URL}/storage/v1/object/public/photos/${storagePath}`;
}

function escapeRegex(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function setImageUrlInFile(slug, placeName, url) {
  let text = fs.readFileSync(FILE, "utf8");
  let cityIdx = text.indexOf(`\n  ${slug}: {`);
  if (cityIdx === -1) cityIdx = text.indexOf(`\n  "${slug}": {`);
  if (cityIdx === -1) throw new Error(`city marker not found: ${slug}`);
  const bpMarker = "\n    best_places: [";
  const bpIdx = text.indexOf(bpMarker, cityIdx);
  if (bpIdx === -1) throw new Error(`best_places not found: ${slug}`);
  const closeIdx = text.indexOf("\n    ],", bpIdx);
  if (closeIdx === -1) throw new Error(`best_places close not found: ${slug}`);

  const before = text.slice(0, bpIdx);
  const block = text.slice(bpIdx, closeIdx);
  const after = text.slice(closeIdx);

  const nameEsc = escapeRegex(placeName);
  const re = new RegExp(`(\\{ name: "${nameEsc}", type: "[a-z]+", description: "(?:[^"\\\\]|\\\\.)*")( \\},)`);
  if (!re.test(block)) {
    throw new Error(`line not found for place "${placeName}" in ${slug}`);
  }
  const newBlock = block.replace(re, `$1, image_url: "${url}"$2`);

  fs.writeFileSync(FILE, before + newBlock + after, "utf8");
}

function alreadyHasImage(slug, placeName) {
  const text = fs.readFileSync(FILE, "utf8");
  let cityIdx = text.indexOf(`\n  ${slug}: {`);
  if (cityIdx === -1) cityIdx = text.indexOf(`\n  "${slug}": {`);
  if (cityIdx === -1) return false;
  const bpIdx = text.indexOf("\n    best_places: [", cityIdx);
  if (bpIdx === -1) return false;
  const closeIdx = text.indexOf("\n    ],", bpIdx);
  if (closeIdx === -1) return false;
  const block = text.slice(bpIdx, closeIdx);
  const nameEsc = escapeRegex(placeName);
  const re = new RegExp(`\\{ name: "${nameEsc}", type: "[a-z]+", description: "(?:[^"\\\\]|\\\\.)*", image_url:`);
  return re.test(block);
}

async function run() {
  let ok = 0;
  let failed = 0;

  outer:
  for (const [slug, places] of Object.entries(CITY_PHOTOS)) {
    for (const [name, photoId] of places) {
      if (alreadyHasImage(slug, name)) { console.log(`~ ${slug} / ${name}: уже есть фото, пропуск`); continue; }
      try {
        const photo = await fetchPhotoById(photoId);
        const url = await uploadToStorage(`${slug}::${name}`, photo.rawUrl);
        setImageUrlInFile(slug, name, url);
        console.log(`✓ ${slug} / ${name} -> id=${photoId} (${photo.authorName})`);
        ok++;
        await sleep(300);
      } catch (e) {
        if (e.message === "RATE_LIMIT") {
          console.error(`\n✗ RATE LIMIT достигнут на ${slug} / ${name}. Останавливаюсь.`);
          break outer;
        }
        console.error(`✗ ${slug} / ${name}: ${e.message}`);
        failed++;
      }
    }
  }

  console.log(`\nГотово (до лимита или до конца списка). ok=${ok} failed=${failed}`);
}

run();
