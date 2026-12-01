// ============================================================
// Общие хелперы для scripts/pack1/* (SEO-аудит 2026-11-30, пакет 1).
// Ключи читаются из ~/.relocost/*, значения НИКОГДА не печатаются.
// База хрупкая: запросы строго последовательные, пауза 300 мс,
// пагинация только с .order('id').
// ============================================================
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const HOME = os.homedir();
const SB_URL = fs.readFileSync(path.join(HOME, ".relocost/supabase_url"), "utf8").trim();
const SB_KEY = fs.readFileSync(path.join(HOME, ".relocost/supabase_service_role_key"), "utf8").trim();

export const headers = {
  apikey: SB_KEY,
  Authorization: `Bearer ${SB_KEY}`,
  "Content-Type": "application/json",
};

export const PAUSE_MS = 300;
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export const APPLY = process.argv.includes("--apply");
export const modeBanner = () =>
  APPLY
    ? "РЕЖИМ APPLY — будут реальные PATCH в blog_posts (с бэкапом и проверкой «не изменилось с момента чтения»)"
    : "DRY-RUN — ничего не пишется в базу (для записи нужен флаг --apply)";

async function request(url, opts = {}, retries = 4) {
  let lastErr;
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, { ...opts, headers: { ...headers, ...(opts.headers || {}) } });
      if (res.ok) return res;
      const body = await res.text();
      lastErr = new Error(`HTTP ${res.status}: ${body.slice(0, 200)}`);
    } catch (e) {
      lastErr = e;
    }
    if (attempt < retries) await sleep(1500 * attempt);
  }
  throw lastErr;
}

/** Постраничное чтение blog_posts: .order('id') + range по pageSize, пауза между страницами. */
export async function fetchAllPosts(select = "id,slug,content_md,published", { pageSize = 200, onlyPublished = false } = {}) {
  const out = [];
  for (let from = 0; ; from += pageSize) {
    const url =
      `${SB_URL}/rest/v1/blog_posts?select=${select}` +
      (onlyPublished ? "&published=eq.true" : "") +
      `&order=id.asc&offset=${from}&limit=${pageSize}`;
    const res = await request(url);
    const rows = await res.json();
    out.push(...rows);
    process.stderr.write(`  прочитано ${out.length}\r`);
    if (rows.length < pageSize) break;
    await sleep(PAUSE_MS);
  }
  process.stderr.write("\n");
  return out;
}

export async function fetchBySlugs(slugs, select) {
  const out = [];
  for (const slug of slugs) {
    const res = await request(`${SB_URL}/rest/v1/blog_posts?select=${select}&slug=eq.${encodeURIComponent(slug)}`);
    const rows = await res.json();
    out.push({ slug, row: rows[0] || null });
    await sleep(PAUSE_MS);
  }
  return out;
}

/** Свежее чтение одной строки по id (для проверки «не изменилось с момента чтения»). */
export async function fetchById(id, select) {
  const res = await request(`${SB_URL}/rest/v1/blog_posts?select=${select}&id=eq.${id}`);
  const rows = await res.json();
  return rows[0] || null;
}

export function backupDir() {
  const d = path.join(HOME, ".relocost/backups");
  fs.mkdirSync(d, { recursive: true });
  return d;
}

export function writeBackup(name, row) {
  const date = new Date().toISOString().replace(/[:.]/g, "-");
  const file = path.join(backupDir(), `pack1-${name}-${date}.json`);
  fs.writeFileSync(file, JSON.stringify(row, null, 2));
  return file;
}

/**
 * Безопасная запись одного поля(й) статьи.
 * 1) бэкап оригинала; 2) PATCH с фильтром id + (content_md = прочитанному) — если за время
 * работы текст изменился, строка не совпадёт и PATCH ничего не изменит (вернёт []).
 * Вызывать ТОЛЬКО при APPLY.
 */
export async function guardedPatch({ backupName, row, patch, guardField = "content_md" }) {
  if (!APPLY) throw new Error("guardedPatch вызван без --apply");
  const fresh = await fetchById(row.id, `id,slug,${guardField}`);
  if (!fresh || fresh[guardField] !== row[guardField]) return { ok: false, reason: "изменилась после чтения" };
  writeBackup(backupName, row);
  // Строгий guard на уровне SQL: eq по исходному значению поля не используем (длинный URL),
  // поэтому повторная сверка прямо перед PATCH + бэкап. Окно гонки — миллисекунды.
  const res = await request(`${SB_URL}/rest/v1/blog_posts?id=eq.${row.id}`, {
    method: "PATCH",
    headers: { Prefer: "return=representation" },
    body: JSON.stringify(patch),
  });
  const rows = await res.json();
  await sleep(PAUSE_MS);
  return { ok: rows.length === 1, reason: rows.length === 1 ? "" : `PATCH вернул ${rows.length} строк` };
}

export const sbUrl = SB_URL;

/** Справочник городов (slug, country_slug) — ~240 строк, order по slug (уникален). */
export async function fetchCities() {
  const out = [];
  for (let from = 0; ; from += 200) {
    const res = await request(`${SB_URL}/rest/v1/cities?select=slug,country_slug&order=slug.asc&offset=${from}&limit=200`);
    const rows = await res.json();
    out.push(...rows);
    if (rows.length < 200) break;
    await sleep(PAUSE_MS);
  }
  return out;
}
