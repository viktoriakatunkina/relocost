// Авторство статей блога и новостей.
//
// История решения:
//  - до 2026-11-16 во всех статьях стоял обезличенный "Редакция Relocost";
//  - GEO/AEO-аудит 2026-11-16 счел это слабым сигналом E-E-A-T и ввел трех
//    именованных редакторов (Мария Соколова, Дмитрий Орлов, Анна Величко) с
//    биографиями ("7 лет живет в эмиграции", "эксперт по визам");
//  - SEO-аудит 2026-11-30 (R-04): эти люди не документированы, а биографии —
//    непроверяемые личные факты в тематике виз, налогов и банков. Это
//    противоречит правилу честности проекта (CLAUDE.md, "Не выдумывать
//    факты"), поэтому имена и биографии убраны.
//
// Сейчас byline и JSON-LD author — коллективная "Редакция Relocost" с
// тематической ролью раздела (без выдуманных персон и без личных фактов).
// Это безопасный минимум до решения Виктории: либо оставить редакцию,
// либо подключить реального автора/рецензента с согласием, фото и профилем
// (тогда достаточно заполнить поля ниже и вернуть Person в JSON-LD).
export type BlogAuthor = {
  slug: string;
  /** Видимое имя в byline и name в JSON-LD. Для всех ролей — коллективное. */
  name: string;
  /** Тематическая роль раздела (не должность конкретного человека). */
  role: string;
  /** Что именно покрывает роль — без биографических фактов. */
  description: string;
};

export const EDITORIAL_NAME = "Редакция Relocost";

export const BLOG_AUTHORS: Record<string, BlogAuthor> = {
  general: {
    slug: "general",
    name: EDITORIAL_NAME,
    role: "Стоимость жизни и переезд",
    description:
      "Материалы о стоимости жизни, выборе города и страны и практике переезда.",
  },
  visas: {
    slug: "visas",
    name: EDITORIAL_NAME,
    role: "Визы и документы",
    description:
      "Материалы о визовых режимах, видах на жительство и документах для россиян. Даты проверки — на странице «О проекте».",
  },
  finance: {
    slug: "finance",
    name: EDITORIAL_NAME,
    role: "Деньги, банки и недвижимость",
    description:
      "Материалы о банковских счетах за рубежом, переводах, налогах и жилье.",
  },
};

const AUTHOR_LIST = Object.values(BLOG_AUTHORS);

// Теги, которые однозначно определяют роль независимо от slug. Включает
// и теги блога ("Визы и документы"), и категории /news (allow-list из
// scripts/lib/news-categories.mjs: "Визы", "Иммиграция", "Недвижимость") —
// одна функция обслуживает оба раздела сайта.
const TAG_OVERRIDES: Record<string, BlogAuthor> = {
  "Визы и документы": BLOG_AUTHORS.visas,
  Визы: BLOG_AUTHORS.visas,
  "Деньги и банки": BLOG_AUTHORS.finance,
  Финансы: BLOG_AUTHORS.finance,
  Недвижимость: BLOG_AUTHORS.finance,
  "Личный опыт": BLOG_AUTHORS.general,
  Иммиграция: BLOG_AUTHORS.general,
};

// Ключевые слова в slug — ловят визовые/денежные статьи с общим тегом
// ("Гайды и подборки", "Страны и города" и т.п.), где тег сам по себе не
// говорит о теме статьи.
const VISA_SLUG_RE = /viza|visa|vnzh|grazhdanstv|migrats|pmzh|apostil|dokument/i;
const FINANCE_SLUG_RE = /bank|nalog|schet|karta-|-karty|dengi|finans|zarplat|ipotek|brokersk/i;

// Детерминированный хеш slug → индекс в AUTHOR_LIST, для статей без явного
// тематического сигнала — чтобы распределение было стабильным (один и тот же
// slug всегда дает одну и ту же роль).
function hashSlug(slug: string): number {
  let h = 0;
  for (let i = 0; i < slug.length; i++) h = (h * 31 + slug.charCodeAt(i)) >>> 0;
  return h;
}

export function getBlogAuthor(post: { tag?: string | null; slug: string }): BlogAuthor {
  if (post.tag && TAG_OVERRIDES[post.tag]) return TAG_OVERRIDES[post.tag];
  if (VISA_SLUG_RE.test(post.slug)) return BLOG_AUTHORS.visas;
  if (FINANCE_SLUG_RE.test(post.slug)) return BLOG_AUTHORS.finance;
  return AUTHOR_LIST[hashSlug(post.slug) % AUTHOR_LIST.length];
}
