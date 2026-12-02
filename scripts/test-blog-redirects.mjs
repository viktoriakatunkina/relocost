// R-11: проверка редиректов блога в proxy.ts (без сети).
// Запуск: node scripts/test-blog-redirects.mjs
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import createJiti from "jiti";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const jiti = createJiti(fileURLToPath(import.meta.url), { alias: { "@": root }, interopDefault: true });
const { blogRedirectPath } = jiti("../lib/blog-redirect-path.ts");
const config = jiti("../config/blog-redirects.json");
const map = config.redirects;

assert.equal(blogRedirectPath("slug"), "/blog/slug");
assert.equal(blogRedirectPath("slug", "en"), "/en/blog/slug");
assert.equal(blogRedirectPath("/city/tbilisi"), "/city/tbilisi");
assert.equal(blogRedirectPath("/country/peru", "uz"), "/uz/country/peru");

for (const [from, to] of Object.entries(map)) {
  assert.ok(to && to !== from, `петля: ${from}`);
  if (to.startsWith("/")) {
    assert.match(to, /^\/(city|country|compare)\/[a-z-]+$/, `${from} → ${to}`);
  } else {
    assert.ok(!to.includes("/"), `${from} → ${to}`);
    assert.ok(!Object.hasOwn(map, to), `цепочка: ${from} → ${to}`);
  }
}

// Сквозная проверка самого proxy: статус 308 и Location для всех записей.
const { NextRequest } = await import("next/server.js");
const loaded = jiti("../proxy.ts");
const proxy = loaded.default ?? loaded;
for (const [from, to] of Object.entries(map)) {
  for (const locale of ["", "/en"]) {
    const res = proxy(new NextRequest(`https://relocost.ru${locale}/blog/${encodeURIComponent(from)}`));
    assert.equal(res.status, 308, from);
    const location = new URL(res.headers.get("location")).pathname;
    assert.equal(location, locale + (to.startsWith("/") ? to : `/blog/${to}`), from);
  }
}
console.log(`OK: ${Object.keys(map).length} записей, proxy: 308 и Location верны`);
