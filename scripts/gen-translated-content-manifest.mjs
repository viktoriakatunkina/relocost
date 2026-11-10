#!/usr/bin/env node
// Генерирует config/translated-content-manifest.json — статический список
// слагов городов/стран, у которых ЕСТЬ реальный перевод на en/uz.
//
// Зачем отдельный файл, а не живое чтение content/i18n/**/*.json из
// middleware.ts: middleware по умолчанию выполняется в Edge Runtime, где нет
// доступа к node:fs (тот же принцип уже применён в middleware.ts для
// config/blog-redirects.json — см. комментарий у blogRedirectsMap). JSON
// вкомпилируется в бандл мидлвара на этапе сборки через статический import.
//
// Находка форензик-аудита #1 (2026-11): middleware безусловно рероутил
// /en/city/* и /en/country/* на русский контент (UNTRANSLATED_SECTION),
// даже когда content/i18n/en/cities/<slug>.json содержит полноценный
// перевод. Этот манифест даёт middleware дёшево (один Set.has()) проверить
// per-slug, есть ли перевод, ПЕРЕД тем как рероутить на ru.
//
// Логика "что считается переводом" продублирована из
// lib/content-i18n.ts::hasAnyTranslatedField — намеренно, т.к. этот скрипт
// плоский .mjs (как и остальные scripts/*.mjs в проекте), а не TS-модуль;
// при изменении той функции синхронизируй и эту копию.
//
// Запускать вручную при добавлении/правке переводов в content/i18n/:
//   node scripts/gen-translated-content-manifest.mjs
// Результат — commit вместе с самими JSON-переводами.

import { readdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, "..");
const I18N_ROOT = join(ROOT, "content", "i18n");
const OUT_PATH = join(ROOT, "config", "translated-content-manifest.json");

const LOCALES = ["en", "uz"];
const KINDS = ["cities", "countries"];

function hasAnyTranslatedField(value) {
  if (typeof value === "string") return value.trim().length > 0;
  if (Array.isArray(value)) return value.some(hasAnyTranslatedField);
  if (value && typeof value === "object") {
    return Object.values(value).some(hasAnyTranslatedField);
  }
  return false;
}

const manifest = {};
for (const locale of LOCALES) {
  manifest[locale] = {};
  for (const kind of KINDS) {
    const dir = join(I18N_ROOT, locale, kind);
    const slugs = [];
    if (existsSync(dir)) {
      for (const file of readdirSync(dir)) {
        if (!file.endsWith(".json")) continue;
        const slug = file.slice(0, -5);
        let parsed;
        try {
          parsed = JSON.parse(readFileSync(join(dir, file), "utf8"));
        } catch {
          continue; // битый JSON — не считаем переводом
        }
        if (hasAnyTranslatedField(parsed)) slugs.push(slug);
      }
    }
    slugs.sort();
    manifest[locale][kind] = slugs;
  }
}

writeFileSync(OUT_PATH, JSON.stringify(manifest, null, 2) + "\n");

const summary = LOCALES.map(
  (l) => `${l}: ${KINDS.map((k) => `${k}=${manifest[l][k].length}`).join(", ")}`,
).join(" | ");
console.log(`Записано ${OUT_PATH}\n${summary}`);
