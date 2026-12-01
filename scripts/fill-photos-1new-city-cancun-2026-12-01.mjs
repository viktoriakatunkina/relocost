// Фото для нового города Канкун (cancun), 2026-12-01. ОДИН скрипт на два шага
// (по образцу fill-hero-photos-5new-cities-...-2026-11-30.mjs и
// fill-best-places-photos-5new-cities-2026-11-17.mjs):
//   1. hero-фото: Supabase Storage (bucket "photos") + метаданные cities.unsplash_*
//      и Cloudflare R2 city/{slug}.jpg НАПРЯМУЮ (обязательный шаг по чек-листу в
//      CLAUDE.md, без него hero дает 404). Требует, чтобы строка города уже была
//      в cities, то есть запускать ПОСЛЕ seed-1-new-city-cancun-2026-12-01.mjs --live.
//   2. фото мест: Supabase Storage + проставление image_url в best_places внутри
//      lib/cities-content.ts (правка файла регэкспом по name/type/description).
//
// СОЗДАН, НО НЕ ЗАПУСКАЛСЯ. Запускает координатор. Режим --dry-run только
// обращается к Unsplash API (GET /photos/{id}) и печатает, что было бы сделано,
// ничего не пишет в Storage/R2/БД/файл.
//
// Все id проверены 2026-12-01 через Unsplash API: для каждого кандидата запрошен
// /photos/{id} (не слепой /search/photos), сверены location/description и
// визуально открыта миниатюра:
//   - hero: запрос "Cancun Mexico hotel zone beach aerial" дал кандидата с
//     description "Cancun" (вид сверху на курорт, пляж и лагуну Зоны отелей).
//     id=yHPKC4BdAPY (Jan Bachor).
//   - Пляж Дельфинес: запрос "Cancun beach sign letters Playa Delfines Mexico"
//     дал кандидата с location.name "Playa Delfines, Boulevard Kukulcan, Hotel
//     Zone, Cancún, Quintana Roo, Mexico". id=wdaIGaZ27iY (Aline Mendoza).
//   - Остров Исла-Мухерес: запрос "Isla Mujeres Mexico" дал кандидата с
//     location.city="Isla Mujeres" и description с "Isla Mujeres, Quintana Roo".
//     id=bfEjIKn7PLg (José Pablo Domínguez). Кадр морской, без застройки,
//     подходит как нейтральная иллюстрация острова.
//   - Чичен-Ица: запрос "Chichen Itza El Castillo pyramid" дал кандидата с
//     location.name "Chichén Itzá, Mérida, Mexico" и alt "landmark photography of
//     Chichen Itza" (на кадре пирамида Эль-Кастильо). id=UfK0P6WygEE (Marv Watson).
//     В геометке Unsplash координаты неточные, но название места указано верно.
//
// Запуск:
//   node scripts/fill-photos-1new-city-cancun-2026-12-01.mjs --dry-run
//   node scripts/fill-photos-1new-city-cancun-2026-12-01.mjs
import { createClient } from "@supabase/supabase-js";

// Защита от случайного запуска: скрипт пишет в Storage, cities, R2 и правит
// lib/cities-content.ts. Без явного --live только объясняет, что сделает.
if (!process.argv.includes("--live")) {
  console.log("DRY-RUN: ничего не записано. Запускайте с --live ПОСЛЕ сида города с --live.");
  process.exit(0);
}
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";

const H = os.homedir();
const dot = (n) => fs.readFileSync(path.join(H, ".relocost", n), "utf8").trim();
const SUPA_URL = dot("supabase_url");
const sb = createClient(SUPA_URL, dot("supabase_service_role_key"), { auth: { persistSession: false } });
const UNSPLASH = dot("unsplash_access_key");

const R2_ACCOUNT_ID = dot("r2_account_id");
const R2_ACCESS_KEY = dot("r2_access_key_id");
const R2_SECRET_KEY = dot("r2_secret_key");
const R2_BUCKET = dot("r2_bucket");
const R2_PUBLIC_URL = dot("r2_public_url");
const R2_ENDPOINT = `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com`;

const HERO = { slug: "cancun", photoId: "yHPKC4BdAPY" };

// Фото мест из best_places (lib/cities-content.ts). Остальные три места
// (Парк Лас-Палапас, Рынок Mercado 28, Музей майя и зона Сан-Мигелито) осознанно
// без фото: поиск Unsplash по ним вернул 0 результатов, лучше без фото, чем с
// неверной картинкой.
const PLACE_PHOTOS = {
  cancun: [
    ["Пляж Дельфинес (Playa Delfines)", "wdaIGaZ27iY"],
    ["Остров Исла-Мухерес", "bfEjIKn7PLg"],
    ["Чичен-Ица", "UfK0P6WygEE"],
  ],
};

const DRY_RUN = process.argv.includes("--dry-run");
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FILE = path.join(__dirname, "..", "lib", "cities-content.ts");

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
  return { rawUrl: p.urls.raw, authorName: p.user.name, authorUrl: p.user.links.html, id: p.id };
}

async function downloadBuffer(rawUrl, params = "&w=1600&q=80&fm=jpg") {
  const res = await fetch(rawUrl + params);
  if (!res.ok) throw new Error(`Download error ${res.status}`);
  return Buffer.from(await res.arrayBuffer());
}

async function uploadToSupabaseStorage(key, buf) {
  const hash = createHash("md5").update(key).digest("hex").slice(0, 16);
  const storagePath = `u/${hash}.jpg`;
  const { error } = await sb.storage.from("photos").upload(storagePath, buf, {
    contentType: "image/jpeg",
    upsert: true,
  });
  if (error) throw error;
  return `${SUPA_URL}/storage/v1/object/public/photos/${storagePath}`;
}

// --- R2 (AWS SigV4) --------------------------------------------------------
const hmac = (key, msg) => {
  const k = typeof key === "string" ? Buffer.from(key, "utf8") : key;
  return crypto.createHmac("sha256", k).update(msg, "utf8").digest();
};

async function r2Request(method, key, buffer = null, contentType = "image/jpeg") {
  const now = new Date();
  const dateStr = now.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const dateOnly = dateStr.slice(0, 8);
  const url = `${R2_ENDPOINT}/${R2_BUCKET}/${key}`;
  const bodyHash = buffer
    ? crypto.createHash("sha256").update(buffer).digest("hex")
    : "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855";

  const headers = {
    "Content-Type": contentType,
    "x-amz-content-sha256": bodyHash,
    "x-amz-date": dateStr,
    "Host": new URL(R2_ENDPOINT).host,
  };
  const sortedKeys = Object.keys(headers).sort();
  const signedHeaders = sortedKeys.map((k) => k.toLowerCase()).join(";");
  const canonReq = [
    method,
    `/${R2_BUCKET}/${key}`,
    "",
    sortedKeys.map((k) => `${k.toLowerCase()}:${headers[k]}`).join("\n") + "\n",
    signedHeaders,
    bodyHash,
  ].join("\n");
  const scope = `${dateOnly}/auto/s3/aws4_request`;
  const strToSign = [
    "AWS4-HMAC-SHA256",
    dateStr,
    scope,
    crypto.createHash("sha256").update(canonReq).digest("hex"),
  ].join("\n");
  const sigKey = hmac(hmac(hmac(hmac(`AWS4${R2_SECRET_KEY}`, dateOnly), "auto"), "s3"), "aws4_request");
  const sig = crypto.createHmac("sha256", sigKey).update(strToSign).digest("hex");
  const auth = `AWS4-HMAC-SHA256 Credential=${R2_ACCESS_KEY}/${scope},SignedHeaders=${signedHeaders},Signature=${sig}`;

  const fetchOpts = { method, headers: { ...headers, Authorization: auth } };
  if (buffer) { fetchOpts.body = buffer; fetchOpts.duplex = "half"; }

  const res = await fetch(url, fetchOpts);
  if (method === "HEAD") return res.ok;
  if (!res.ok) throw new Error(`R2 ${method} ${res.status}: ${(await res.text()).slice(0, 200)}`);
  return true;
}
async function existsInR2(key) { return r2Request("HEAD", key); }
async function uploadToR2(key, buf) { return r2Request("PUT", key, buf); }

async function uploadPlaceToStorage(key, rawUrl) {
  const buf = await downloadBuffer(rawUrl, "&w=1200&q=80&fm=jpg");
  return uploadToSupabaseStorage(key, buf);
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

async function runHero() {
  const c = HERO;
  const { data: cityRow, error: selErr } = await sb.from("cities").select("unsplash_url").eq("slug", c.slug).maybeSingle();
  if (selErr) throw selErr;
  if (!cityRow && !DRY_RUN) throw new Error(`города ${c.slug} нет в cities: сначала seed --live`);
  if (!cityRow) console.log(`  (города ${c.slug} пока нет в cities: до seed --live это нормально для dry-run)`);
  const photo = await fetchPhotoById(c.photoId);
  console.log(`hero ${c.slug}: Unsplash id=${photo.id} (${photo.authorName})`);
  if (DRY_RUN) { console.log("  [DRY] запись в Storage/R2/БД пропущена"); return; }
  const buf = await downloadBuffer(photo.rawUrl);

  if (!cityRow?.unsplash_url) {
    const storageUrl = await uploadToSupabaseStorage(`hero::${c.slug}`, buf);
    const { error } = await sb
      .from("cities")
      .update({
        unsplash_photo_id: photo.id,
        unsplash_url: storageUrl,
        unsplash_author_name: photo.authorName,
        unsplash_author_url: photo.authorUrl,
      })
      .eq("slug", c.slug);
    if (error) throw error;
    console.log(`✓ [Supabase Storage] ${c.slug}`);
  } else {
    console.log(`~ [Supabase Storage] ${c.slug}: уже есть unsplash_url, пропуск`);
  }

  const r2Key = `city/${c.slug}.jpg`;
  if (await existsInR2(r2Key)) {
    console.log(`~ [R2] ${c.slug}: уже существует, пропуск`);
  } else {
    await uploadToR2(r2Key, buf);
    console.log(`✓ [R2] ${c.slug} -> ${R2_PUBLIC_URL}/${r2Key}`);
  }
}

async function runPlaces() {
  let ok = 0, failed = 0;
  for (const [slug, places] of Object.entries(PLACE_PHOTOS)) {
    for (const [name, photoId] of places) {
      if (alreadyHasImage(slug, name)) { console.log(`~ ${slug} / ${name}: уже есть фото, пропуск`); continue; }
      try {
        const photo = await fetchPhotoById(photoId);
        if (DRY_RUN) { console.log(`[DRY] ${slug} / ${name} -> id=${photoId} (${photo.authorName})`); ok++; continue; }
        const url = await uploadPlaceToStorage(`${slug}::${name}`, photo.rawUrl);
        setImageUrlInFile(slug, name, url);
        console.log(`✓ ${slug} / ${name} -> id=${photoId} (${photo.authorName})`);
        ok++;
        await sleep(300);
      } catch (e) {
        if (e.message === "RATE_LIMIT") { console.error(`✗ RATE LIMIT на ${slug} / ${name}. Останавливаюсь.`); return { ok, failed }; }
        console.error(`✗ ${slug} / ${name}: ${e.message}`);
        failed++;
      }
    }
  }
  return { ok, failed };
}

async function run() {
  console.log(`Фото для Канкуна${DRY_RUN ? " [DRY RUN]" : ""}\n`);
  try {
    await runHero();
  } catch (e) {
    console.error(`✗ hero: ${e.message}`);
    process.exitCode = 1;
  }
  const { ok, failed } = await runPlaces();
  console.log(`\nГотово. places ok=${ok} failed=${failed}`);
  if (failed) process.exitCode = 1;
}

run();
