// Заливает фото для best_places (Гетеборг, Тампере, Бирмингем, Брисбен,
// Чикаго) в lib/cities-content.ts. Источник: Unsplash API (/photos/{id},
// не слепой /search/photos) -> Supabase Storage bucket "photos". Та же
// механика, что и в fill-best-places-photos-5new-cities-2026-11-16.mjs
// (патчит файл регэкспом по name/type/description, а не парсит AST).
//
// ЧАСТИЧНОЕ покрытие в этой волне (5 из 30 мест) — упёрлись в rate limit
// demo-приложения Unsplash (50 запросов/час) после подтверждения этих 5
// кандидатов; остаток (в основном Тампере целиком — узкие финские запросы
// "Pyynikki tower"/"Muumimuseo" либо дали 0 результатов, либо нерелевантный
// результат с другой узнаваемой вышкой — Burana Tower, не Pyynikki) оставлен
// без фото осознанно, лучше без фото, чем с неверной картинкой.
//
// Подробности по каждому подтвержденному кандидату (сверено через
// /photos/{id}, поле location и/или description, 2026-11-17):
//   - Гетеборг — "Лисеберг (Liseberg)": запрос "Liseberg amusement park"
//     вернул кандидата с description "The roller coaster Helix at Liseberg
//     amusement park in Göteborg, Sweden." id=IDRxdKS9atA (Hannes Knutsson).
//   - Бирмингем — "Библиотека Бирмингема (Library of Birmingham)": запрос
//     "Library of Birmingham" вернул кандидата с description "Architecture-
//     Library of Birmingham by Mecanoo..." и location.city="Birmingham".
//     id=pxlT66IbgFI (Paulina Milde-Jachowska). (Bullring/бык — тот же
//     мотив, что уже использован в hero-фото этой волны, намеренно НЕ
//     продублирован вторым фото того же места на одной странице.)
//   - Брисбен — "South Bank Parklands": запрос "South Bank Brisbane Streets
//     Beach" вернул кандидата с location.city="Brisbane" и description
//     "Inland swimming area pool" — лагуна Streets Beach. id=W8_8ZgMfbw8
//     (Nico Smit).
//   - Чикаго — "Миллениум-парк (Millennium Park)": запрос "Chicago skyline"
//     (повторный поиск, не тот же кандидат, что в hero) вернул кандидата с
//     location.name="Cloud Gate, East Randolph Street, Chicago, IL, USA".
//     id=-BKfKS57MaI (Justin Shim).
//   - Чикаго — "Институт искусств Чикаго (Art Institute of Chicago)": запрос
//     "Art Institute of Chicago" вернул кандидата со знаменитыми
//     бронзовыми львами у входа, description "Art Institute of Chicago" и
//     location.name="Art Institute of Chicago, South Michigan Avenue,
//     Chicago, IL, USA". id=PIOrqPJg6ak (Daniel Romero).
//
// Запуск:
//   node scripts/fill-best-places-photos-5new-cities-2026-11-17.mjs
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
  gothenburg: [
    ["Лисеберг (Liseberg)", "IDRxdKS9atA"],
  ],
  birmingham: [
    ["Библиотека Бирмингема (Library of Birmingham)", "pxlT66IbgFI"],
  ],
  brisbane: [
    ["South Bank Parklands", "W8_8ZgMfbw8"],
  ],
  chicago: [
    ["Миллениум-парк (Millennium Park)", "-BKfKS57MaI"],
    ["Институт искусств Чикаго (Art Institute of Chicago)", "PIOrqPJg6ak"],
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
