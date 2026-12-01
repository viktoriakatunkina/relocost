// Фото для Самары (samara): hero-фото + фото двух мест best_places. ТОЛЬКО
// СОЗДАН, не запускался. Выполнять координатору ПОСЛЕ боевого запуска
// seed-new-city-samara-2026-12-01.mjs --live (hero обновляет строку cities).
//
// Что делает:
//   1. Hero: Unsplash /photos/{id} -> Supabase Storage (bucket "photos") +
//      cities.unsplash_url/unsplash_photo_id/unsplash_author_name/
//      unsplash_author_url; затем Cloudflare R2 city/{slug}.jpg (обязательный
//      шаг по чек-листу CLAUDE.md, иначе hero отдает 404).
//   2. best_places: Unsplash /photos/{id} -> Supabase Storage, затем в
//      lib/cities-content.ts дописывается image_url к нужному месту (патч
//      регэкспом, как в fill-best-places-photos-5new-cities-2026-11-17.mjs).
//
// Все id проверены 2026-12-01 через /photos/{id} (не слепой поиск), миниатюры
// просмотрены глазами:
//   - hero 7bvTuS-feYU (Red Shuheart): location.city="Samara", Russia; вид на
//     город с Волги, теги "samara, volga river".
//   - "Набережная Волги" MXk2WUW1aIo (Red Shuheart): location.city="Samara",
//     Russia; набережная с речным вокзалом, теги "river, riverside, port".
//   - "Площадь Славы и Монумент Славы" aGqjrfb63Ac (Pavel Neznanov):
//     location.city="Samara", Russia; Монумент Славы на фоне Жигулевских гор.
// Остальные места фото не получили осознанно (нет проверяемого кандидата) —
// лучше без фото, чем с неверным.
//
// Запуск:
//   node scripts/fill-photos-new-city-samara-2026-12-01.mjs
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

const CITIES = [
  { slug: "samara", photoId: "7bvTuS-feYU" },
];

// [slug, название места как в lib/cities-content.ts, unsplash id]
const PLACE_PHOTOS = [
  ["samara", "Набережная Волги", "MXk2WUW1aIo"],
  ["samara", "Площадь Славы и Монумент Славы", "aGqjrfb63Ac"],
];

const FILE = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "lib", "cities-content.ts");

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

async function run() {
  let ok = 0, failed = 0;
  for (const c of CITIES) {
    try {
      const { data: cityRow } = await sb.from("cities").select("unsplash_url").eq("slug", c.slug).maybeSingle();
      const photo = await fetchPhotoById(c.photoId);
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
        console.log(`✓ [Supabase Storage] ${c.slug} -> id=${photo.id} (${photo.authorName})`);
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
      ok++;
      await sleep(400);
    } catch (e) {
      if (e.message === "RATE_LIMIT") {
        console.error(`\n✗ RATE LIMIT на ${c.slug}. Останавливаюсь.`);
        break;
      }
      console.error(`✗ ${c.slug}: ${e.message}`);
      failed++;
    }
  }
  for (const [slug, name, photoId] of PLACE_PHOTOS) {
    try {
      if (alreadyHasImage(slug, name)) { console.log(`~ ${slug} / ${name}: уже есть фото, пропуск`); continue; }
      const photo = await fetchPhotoById(photoId);
      const url = await uploadPlaceToStorage(`${slug}::${name}`, photo.rawUrl);
      setImageUrlInFile(slug, name, url);
      console.log(`✓ ${slug} / ${name} -> id=${photoId} (${photo.authorName})`);
      ok++;
      await sleep(400);
    } catch (e) {
      if (e.message === "RATE_LIMIT") { console.error("✗ RATE LIMIT. Останавливаюсь."); break; }
      console.error(`✗ ${slug} / ${name}: ${e.message}`);
      failed++;
    }
  }
  console.log(`\nГотово. ok=${ok} failed=${failed}`);
}

run();
