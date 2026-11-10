// Заливает фото для best_places (Сан-Паулу, Осло, Манчестер) в
// lib/cities-content.ts. Источник: Unsplash Search API -> Supabase Storage
// bucket "photos". Та же механика, что и в прошлых волнах (патчит файл
// регэкспом по name/type/description, а не парсит AST).
//
// ЧАСТИЧНОЕ покрытие в этой волне (14 из 18 мест) — часть целевых запросов
// дали 0 релевантных результатов на Unsplash либо только общие/неузнаваемые
// кадры (особенно Afflecks и Манчестерская художественная галерея —
// найденные кандидаты не идентифицируются однозначно как именно эти
// места), оставлены без фото осознанно, лучше без фото, чем с неверной
// картинкой.
//
// Подробности по каждому подтверждённому кандидату:
//   Сан-Паулу (5 из 6):
//     - "Avenida Paulista" — запрос "Sao Paulo cityscape MASP" вернул
//       аэрофотоснимок главной авеню с небоскрёбами и телебашнями —
//       однозначно узнаваемый вид (другой кадр, чем у hero-фото того же
//       запроса). id=BxoaHOKCD_Q (Joao Tzanno).
//     - "Парк Ибирапуэра (Ibirapuera)" — запрос "Ibirapuera Park Sao Paulo"
//       вернул вид на озеро с обелиском Ибирапуэра (Monumento às Bandeiras
//       рядом), видным над кронами деревьев — характерная локация парка.
//       id=ptTYDwbqiz8 (Isabel Gonçalves).
//     - "Муниципальный рынок (Mercado Municipal)" — запрос "Mercado
//       Municipal Sao Paulo" вернул вид сверху на торговые ряды под
//       витражными сводами — однозначное подтверждение интерьера здания
//       1933 года. id=3duHoGvXZuw (Nadine Marfurt).
//     - "Вила-Мадалена (Vila Madalena)" — запрос "Beco do Batman Sao Paulo
//       graffiti alley" вернул уличную сцену с ярким граффити и
//       португалоязычными надписями на стене — характерная локация района
//       (конкретный переулок Beco do Batman не идентифицирован с полной
//       уверенностью, фото привязано к району в целом). id=a2iobHWRPgc
//       (Simone Dinoia).
//     - "Кафедральный собор Се (Catedral da Sé)" — запрос "Catedral da Se
//       Sao Paulo" вернул фронтальный вид на неоготический собор с двумя
//       шпилями и пальмами на площади — прямое подтверждение.
//       id=D_-4GxA6cJA (Brunno Tozzo).
//     - "MASP (Музей искусства Сан-Паулу)" — целевые запросы вернули только
//       интерьерные кадры без узнаваемого фасада на красных опорах,
//       оставлен без фото.
//   Осло (5 из 6):
//     - "Парк Вигеланна (Vigelandsparken)" — запрос "Vigeland sculpture
//       park Oslo" вернул вид на Монолит (Monolitten) с лестницей и
//       окружающими скульптурами — главный и самый узнаваемый объект
//       парка. id=-pG0RZ36pXE (Marius Tandberg).
//     - "Опера Осло (Oslo Opera House)" — запрос "Oslo Opera House harbour"
//       вернул широкий вид на здание с воды — другой кадр, чем у hero-фото.
//       id=3QGfNZpZA-g (Jonas Schöne).
//     - "Акерсельва (Akerselva)" — запрос "Grunerlokka Oslo river old
//       factory" вернул вид на реку с кирпичной фабричной трубой и старым
//       зданием фабрики на закате — прямое подтверждение характерного
//       пейзажа реки. id=HyTf5KQgsX8 (Eirik Skarstein).
//     - "Холменколлен (Holmenkollen)" — запрос "Holmenkollen ski jump Oslo"
//       вернул кадр металлической эстакады трамплина снизу — однозначно
//       узнаваемая конструкция. id=K1HSz-K1Bqo (Juup Schram).
//     - "Крепость Акерсхус (Akershus Fortress)" — запрос "Akershus Fortress
//       Oslo" вернул вид на крепость с воды — стены, башни и шпили замка.
//       id=5MUIsexwNG0 (Andriy Oliynyk).
//     - "Матхаллен Осло (Mathallen Oslo)" — целевые запросы дали 0
//       релевантных результатов (прямые текстовые запросы "Mathallen Oslo"
//       и "Oslo food market hall" не вернули вообще ни одного результата),
//       оставлен без фото.
//   Манчестер (4 из 6):
//     - "Northern Quarter" — запрос "Northern Quarter Manchester street
//       art" вернул яркую стену с радужным муралом на кирпичном здании —
//       характерная локация района. id=e0zwmq36VQM (Jonny Gios).
//     - "Манчестерский собор (Manchester Cathedral)" — запрос "Manchester
//       Cathedral" вернул фронтальный вид на готическую зубчатую башню
//       собора — однозначно узнаваемый силуэт. id=VsevQBYDcQ0 (Cláudio
//       Luiz Castro).
//     - "MediaCityUK" — запрос "MediaCityUK Salford Quays" вернул закатный
//       вид на кластер зданий набережной, включая характерное здание с
//       ромбовидным фасадом ("The Greenhouse"). id=o1nfIn7rKH4 (Orry
//       Verducci).
//     - "Библиотека Джона Райландса (John Rylands Library)" — запрос "John
//       Rylands Library Manchester" вернул вид на длинный читальный зал с
//       красной ковровой дорожкой и сводчатым неоготическим потолком —
//       прямое подтверждение интерьера. id=ZPXAr1vayZA (_ Cécile).
//     - "Художественная галерея Манчестера (Manchester Art Gallery)" —
//       единственный найденный кандидат оказался общим кадром интерьера
//       без узнаваемых признаков именно этого здания, оставлен без фото.
//     - "Afflecks" — целевые запросы вернули не относящиеся к зданию
//       кадры (часовая башня отеля Principal вместо торгового центра
//       Afflecks и общие уличные сцены), оставлен без фото.
//
// Запуск:
//   node scripts/fill-best-places-photos-3new-cities-saopaulo-oslo-manchester-2026-11-10.mjs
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

// Проверенные вручную конкретные id фотографий (см. комментарий выше) —
// НЕ текстовый запрос, чтобы избежать повторного автопоиска непроверенного
// результата при повторном запуске скрипта.
const CITY_PHOTOS = {
  "sao-paulo": [
    ["Avenida Paulista", "BxoaHOKCD_Q"],
    ["Парк Ибирапуэра (Ibirapuera)", "ptTYDwbqiz8"],
    ["Муниципальный рынок (Mercado Municipal)", "3duHoGvXZuw"],
    ["Вила-Мадалена (Vila Madalena)", "a2iobHWRPgc"],
    ["Кафедральный собор Се (Catedral da Sé)", "D_-4GxA6cJA"],
  ],
  oslo: [
    ["Парк Вигеланна (Vigelandsparken)", "-pG0RZ36pXE"],
    ["Опера Осло (Oslo Opera House)", "3QGfNZpZA-g"],
    ["Акерсельва (Akerselva)", "HyTf5KQgsX8"],
    ["Холменколлен (Holmenkollen)", "K1HSz-K1Bqo"],
    ["Крепость Акерсхус (Akershus Fortress)", "5MUIsexwNG0"],
  ],
  manchester: [
    ["Northern Quarter", "e0zwmq36VQM"],
    ["Манчестерский собор (Manchester Cathedral)", "VsevQBYDcQ0"],
    ["MediaCityUK", "o1nfIn7rKH4"],
    ["Библиотека Джона Райландса (John Rylands Library)", "ZPXAr1vayZA"],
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
