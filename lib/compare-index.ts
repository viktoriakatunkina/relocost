// R-10 (SEO-аудит 2026-11-30): /compare/[pair] отдавал 200 + index,follow для
// ЛЮБОЙ комбинации городов (до ~40 000 пар через ISR, dynamicParams=true) —
// ловушка краулинга и нагрузка на БД. Здесь единый белый список пар, которые
// осознанно индексируются и попадают в sitemap и хаб /compare. Все остальные
// пары продолжают открываться для людей (ссылки «X или Москва» и т.п.), но
// получают robots noindex,follow, а не 404: 404 мог бы выбить из индекса пары,
// которые уже приносят трафик.
//
// Состав белого списка:
//  1. 66 пар топ-городов (TOP_COMPARE_SLUGS) — прежний состав sitemap;
//  2. страновые пары (COUNTRY_COMPARE_PAIRS) — спрос подтверждён Яндекс.Suggest;
//  3. пары, на которые канонизированы блог-статьи (BLOG_CANONICAL_TO_COMPARE):
//     статья отдаёт canonical на /compare/<пара>, значит сама пара обязана
//     индексироваться, иначе сигналы противоречат друг другу;
//  4. пары с реальными визитами из Метрики за 90 дней (TRAFFIC_COMPARE_PAIRS).
import { TOP_COMPARE_SLUGS } from "@/lib/compare";
import { countryComparePairSlugs } from "@/lib/compare-countries";
import { BLOG_CANONICAL_TO_COMPARE } from "@/lib/blog-compare-canonical";

// Пары с ≥10 визитов (люди, без роботов) за 90 дней на 2026-12-01, Метрика
// 109622218. Слаги в каноническом (алфавитном) порядке. Расширять по данным
// Метрики, а не «на глаз».
export const TRAFFIC_COMPARE_PAIRS: readonly string[] = [
  "kazakhstan-vs-russia",
  "thailand-vs-vietnam",
  "minsk-vs-moscow",
  "london-vs-moscow",
  "moscow-vs-new-york",
  "kaliningrad-vs-spb",
  "moscow-vs-spb",
  "belarus-vs-kazakhstan",
  "krasnodar-vs-moscow",
  "kaliningrad-vs-moscow",
  "london-vs-new-york",
  "moscow-vs-sochi",
  // 2026-12-01: статья sankt-peterburg-ili-ekaterinburg-2026 больше не канонизируется на пару (R-18),
  // у самой пары 5 органических визитов — не терять индексацию.
  "spb-vs-yekaterinburg",
  // 2026-12-02: moskva-ili-almaty-2026 больше не канонизируется на пару; у самой пары 8 органических визитов.
  "almaty-vs-moscow",
];

function canon(pair: string): string {
  const m = pair.match(/^(.+)-vs-(.+)$/);
  if (!m) return pair;
  const [a, b] = [m[1], m[2]].sort();
  return `${a}-vs-${b}`;
}

function topCityPairs(): string[] {
  const slugs = [...TOP_COMPARE_SLUGS].sort();
  const out: string[] = [];
  for (let i = 0; i < slugs.length; i++) {
    for (let j = i + 1; j < slugs.length; j++) out.push(`${slugs[i]}-vs-${slugs[j]}`);
  }
  return out;
}

let cached: string[] | null = null;

/** Канонические (алфавитные) пары, которые индексируются. Без дублей. */
export function indexableComparePairs(): string[] {
  if (!cached) {
    cached = Array.from(
      new Set(
        [
          ...topCityPairs(),
          ...countryComparePairSlugs(),
          ...Object.values(BLOG_CANONICAL_TO_COMPARE),
          ...TRAFFIC_COMPARE_PAIRS,
        ].map(canon),
      ),
    ).sort();
  }
  return cached;
}

/** true, если пара (в любом порядке слагов) входит в белый список индексации. */
let cachedSet: Set<string> | null = null;
export function isIndexableComparePair(pair: string): boolean {
  if (!cachedSet) cachedSet = new Set(indexableComparePairs());
  return cachedSet.has(canon(pair));
}

/** Путь пары в каноническом (алфавитном) порядке: tbilisi + moscow → /compare/moscow-vs-tbilisi.
 *  Ссылка в неканоническом порядке уходит через 308, лишний прыжок для людей и краулера. */
export function canonicalCompareHref(aSlug: string, bSlug: string): string {
  const [a, b] = [aSlug, bSlug].sort();
  return `/compare/${a}-vs-${b}`;
}
