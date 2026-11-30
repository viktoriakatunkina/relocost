// Заливает hero-фото для 10 новых городов этой волны (Ростов-на-Дону,
// Нижний Новгород, Глазго, Сиэтл, Далянь, Роттердам, Джидда, Тунис,
// Гвадалахара, Флорианополис) — ОБА хранилища сразу, та же конвенция, что и
// в fill-hero-photos-5new-cities-2026-11-17.mjs:
//   1. Supabase Storage (bucket "photos") + метаданные cities.unsplash_url/
//      unsplash_photo_id/unsplash_author_name/unsplash_author_url.
//   2. Cloudflare R2 (city/{slug}.jpg) НАПРЯМУЮ — ОБЯЗАТЕЛЬНЫЙ шаг (см.
//      чек-лист в CLAUDE.md "добавление нового города"): без него hero-фото
//      отдавало бы 404.
//
// Все id ниже — результат проверки через Unsplash API 2026-11-18: для
// каждого кандидата запрошен /photos/{id} (не слепой /search/photos) и
// сверено поле location (city/country) и/или description:
//   - Ростов-на-Дону: запрос "Rostov Don river" дал кандидата с description
//     "A large boat travelling down the Don River past tall buildings,
//     Rostov-on-Don, Russia." и location.city="Rostov-on-Don", координаты
//     совпадают с центром города. id=wkVi9mWTZzg (Alexandr Popadin).
//   - Нижний Новгород: запрос "Nizhny Novgorod kremlin" дал кандидата с
//     description "Kremlin, centre of the city, 25.09.22" и
//     location.city="Nizhny Novgorod", координаты точно совпадают с центром
//     города. id=ik1-qlGtiwk (Alexandra Komen).
//   - Глазго: запрос "Glasgow Scotland city" дал кандидата с description
//     "George Square in Glasgow, Scotland" и location.name="George Square,
//     Glasgow, UK". id=xppFv5BuPLE (Dorin Seremet).
//   - Сиэтл: запрос "Seattle skyline space needle" дал кандидата с
//     description "Seattle skyline with Mt. Rainier in background." — явное
//     текстовое подтверждение, location не заполнена у автора.
//     id=dCG1AKxfdhY (Lalit Gupta).
//   - Далянь: запрос "Dalian China city" дал кандидата с description "city
//     scape dalian north eastern china" и location.city="Dalian", координаты
//     точно совпадают с центром города. id=HkjzHtAZZWc (Chuck Eugene).
//   - Роттердам: запрос "Rotterdam skyline Erasmusbrug" дал кандидата с
//     description "Erasmus Bridge in Rotterdam..." и location.city=
//     "Rotterdam". id=mzrPiJ2Rnxc (Arnout van Nieuwkoop).
//   - Джидда: запрос "Jeddah Saudi Arabia corniche" дал кандидата с
//     description "Jeddah" и location.city="Jeddah", координаты близко к
//     центру города. id=635VLTHmmdI (Asim Alghamdi).
//   - Тунис: запрос "Tunis city center Habib Bourguiba" дал кандидата с
//     description "Centre urbain nord de Tunis." и location.city="Tunis".
//     id=b_fl-Fu0U6s (Christian Gabi).
//   - Гвадалахара: запрос "Guadalajara Mexico cathedral" дал кандидата с
//     description "Guadalajara City Downtown" и location.city="Guadalajara".
//     id=c-D6CnMomeg (Jose Juan).
//   - Флорианополис: запрос "Florianopolis Brazil beach" дал кандидата с
//     description "Beach of Ingleses" (реальный пляж в черте города) и
//     location.city="Florianópolis". id=aaGo0H1I780 (Analia Ferrario).
//
// Запуск: node scripts/fill-hero-photos-10new-cities-2026-11-18.mjs
import { createClient } from "@supabase/supabase-js";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import { createHash } from "node:crypto";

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
  { slug: "rostov-na-donu", photoId: "wkVi9mWTZzg" },
  { slug: "nizhny-novgorod", photoId: "ik1-qlGtiwk" },
  { slug: "glasgow", photoId: "xppFv5BuPLE" },
  { slug: "seattle", photoId: "dCG1AKxfdhY" },
  { slug: "dalian", photoId: "HkjzHtAZZWc" },
  { slug: "rotterdam", photoId: "mzrPiJ2Rnxc" },
  { slug: "jeddah", photoId: "635VLTHmmdI" },
  { slug: "tunis", photoId: "b_fl-Fu0U6s" },
  { slug: "guadalajara", photoId: "c-D6CnMomeg" },
  { slug: "florianopolis", photoId: "aaGo0H1I780" },
];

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
  console.log(`\nГотово. ok=${ok} failed=${failed}`);
}

run();
