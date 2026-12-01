#!/usr/bin/env node
// Пакет 6, шаг 2: запись согласованной карты (scripts/pack6/final-map.json) в config/blog-redirects.json.
// Ключ = скрываемый slug, значение = победитель; существующие ключи, чьи цели менялись, перенаправляются на финального победителя.
import fs from "node:fs";
const P = "config/blog-redirects.json";
const cfg = JSON.parse(fs.readFileSync(P, "utf8"));
const { changes } = JSON.parse(fs.readFileSync("scripts/pack6/final-map.json", "utf8"));
let added = 0, retargeted = 0;
for (const [k, t] of changes) {
  if (k in cfg.redirects) { if (cfg.redirects[k] !== t) { cfg.redirects[k] = t; retargeted++; } }
  else { cfg.redirects[k] = t; added++; }
}
cfg["_comment_pack6_consolidation_2026_12_01"] =
  "308-редиректы пакета 6 SEO-аудита (консолидация блога, 2026-12-01, явное согласие Виктории): IT-кластер по странам, налоговое резидентство, nomad-визы, рейтинги «куда переехать», визовые кластеры. " +
  `${added} новых ключей и ${retargeted} перенаправленных (переназначение цели без цепочек). Проигравшие скрываются (published=false после деплоя этой карты), тексты сохранены в ~/.relocost/backups/pack6-2026-12-01/. ` +
  "Планы и проверки: досье/консолидация-блога-2026-12-01/. Факты проигравших в победителей НЕ переносились (источники не подтверждены проверкой).";
fs.writeFileSync(P, JSON.stringify(cfg, null, 2) + "\n");
console.log(`добавлено ${added}, перенаправлено ${retargeted}; всего ключей redirects: ${Object.keys(cfg.redirects).length}`);
