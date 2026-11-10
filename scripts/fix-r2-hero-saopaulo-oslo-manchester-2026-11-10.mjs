// Точечный фикс: hero-фото для Сан-Паулу/Осло/Манчестера отдавали 404 на
// проде, потому что lib/photo.ts::cityPhotoSrc() безусловно строит URL
// ${R2_BASE}/city/{slug}.jpg, предполагая, что ОДНОРАЗОВЫЙ bulk-скрипт
// migrate-to-r2.mjs уже залил туда файл — а его статический словарь CITIES
// не содержит эти 3 новых города (добавлены только что, 2026-11-10).
//
// Реальное фото уже лежит в Supabase Storage (cities.unsplash_url, залито
// scripts/fill-hero-photos-3new-cities-saopaulo-oslo-manchester-2026-11-10.mjs),
// но cityPhotoSrc() его игнорирует и всегда уходит на slug-путь в R2.
//
// Этот скрипт закрывает именно этот пробел — заливает ТЕ ЖЕ самые фото
// (те же Unsplash photo id, что и в fill-hero-photos-...), просто в R2 под
// city/{slug}.jpg, чтобы slug-путь из cityPhotoSrc() начал резолвиться.
// НЕ трогает Supabase — только Unsplash API (fetch по id, без search) + R2.
//
// Запуск: node scripts/fix-r2-hero-saopaulo-oslo-manchester-2026-11-10.mjs

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";

const HOME = os.homedir();
function readSecret(name) {
  const p = path.join(HOME, ".relocost", name);
  return fs.readFileSync(p, "utf8").trim();
}

const R2_ACCOUNT_ID = readSecret("r2_account_id");
const R2_ACCESS_KEY = readSecret("r2_access_key_id");
const R2_SECRET_KEY = readSecret("r2_secret_key");
const R2_BUCKET = readSecret("r2_bucket");
const R2_PUBLIC_URL = readSecret("r2_public_url");
const UNSPLASH_KEY = readSecret("unsplash_access_key");
const R2_ENDPOINT = `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com`;

// Те же id, что уже проверены и залиты в Supabase Storage (см. комментарий
// в fill-hero-photos-3new-cities-saopaulo-oslo-manchester-2026-11-10.mjs).
const CITIES = [
  { slug: "sao-paulo", photoId: "UzN-d1g4moY" },
  { slug: "oslo", photoId: "7ouGnNoQVIY" },
  { slug: "manchester", photoId: "P_C9ONoCsb8" },
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function fetchPhotoById(id) {
  const res = await fetch(`https://api.unsplash.com/photos/${id}`, {
    headers: { Authorization: `Client-ID ${UNSPLASH_KEY}` },
  });
  if (!res.ok) throw new Error(`Unsplash ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const p = await res.json();
  return p.urls.raw;
}

async function downloadPhoto(rawUrl) {
  const url = `${rawUrl}&w=1600&q=80&fm=jpg&fit=crop`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Download error ${res.status}: ${url}`);
  return Buffer.from(await res.arrayBuffer());
}

const hmac = (key, msg, enc) => {
  const k = typeof key === "string" ? Buffer.from(key, "utf8") : key;
  return crypto.createHmac("sha256", k).update(msg, "utf8").digest(enc || "");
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
async function uploadToR2(key, buffer) { return r2Request("PUT", key, buffer); }

async function main() {
  console.log(`Bucket: ${R2_BUCKET}  Public: ${R2_PUBLIC_URL}`);
  for (const { slug, photoId } of CITIES) {
    const key = `city/${slug}.jpg`;
    if (await existsInR2(key)) {
      console.log(`[EXISTS, пропуск] ${key}`);
      continue;
    }
    console.log(`[скачиваю] ${slug} (unsplash id=${photoId})…`);
    const rawUrl = await fetchPhotoById(photoId);
    const buf = await downloadPhoto(rawUrl);
    await uploadToR2(key, buf);
    console.log(`[✓ R2] ${R2_PUBLIC_URL}/${key} (${buf.length} байт)`);
    await sleep(400);
  }
  console.log("Готово.");
}

main().catch((e) => { console.error(e); process.exit(1); });
