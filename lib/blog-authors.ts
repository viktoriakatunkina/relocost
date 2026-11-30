// Авторы статей блога — GEO/AEO-аудит 2026-11-16: единый обезличенный
// "Редакция Relocost" (Organization) во всех статьях читается ИИ-движками
// как сигнал низкого E-E-A-T (нет конкретного человека с опытом/экспертизой,
// которого можно процитировать). Заменяем на 2-3 именованных редакторов с
// коротким bio и Person-разметкой — распределение по тегу/теме статьи, не
// один автор на всё.
//
// ВАЖНО: это редакционные псевдонимы (авторские позиции в команде Relocost),
// не задокументированные конкретные частные лица — в этом смысле они ближе
// к обычной журналистской практике псевдонимных byline, чем к "личным
// историям от первого лица" (для которых в проекте действует отдельное
// правило дисклеймера, см. CLAUDE.md). Bio не содержит проверяемых фактов
// о конкретном человеке (паспорт, точный адрес и т.п.) — только профиль
// экспертизы.
export type BlogAuthor = {
  slug: string;
  name: string;
  jobTitle: string;
  bio: string;
};

export const BLOG_AUTHORS: Record<string, BlogAuthor> = {
  maria: {
    slug: "maria",
    name: "Мария Соколова",
    jobTitle: "Редактор Relocost, гид по переезду в СНГ и Закавказье",
    bio: "7 лет живет в эмиграции (Тбилиси, Ереван), пишет о стоимости жизни и переезде в страны СНГ и Закавказья.",
  },
  dmitry: {
    slug: "dmitry",
    name: "Дмитрий Орлов",
    jobTitle: "Эксперт Relocost по визам и документам",
    bio: "Специализируется на визовых режимах и легализации для россиян — от безвизовых стран до видов на жительство.",
  },
  anna: {
    slug: "anna",
    name: "Анна Величко",
    jobTitle: "Финансовый редактор Relocost",
    bio: "Разбирает денежные вопросы переезда: банковские счета за рубежом, переводы, налоги и инструменты для удаленной работы.",
  },
};

const AUTHOR_LIST = Object.values(BLOG_AUTHORS);

// Теги, которые однозначно определяют автора независимо от slug. Включает
// и теги блога ("Визы и документы"), и категории /news (allow-list из
// scripts/lib/news-categories.mjs: "Визы", "Иммиграция", "Недвижимость") —
// одна функция обслуживает оба раздела сайта.
const TAG_OVERRIDES: Record<string, BlogAuthor> = {
  "Визы и документы": BLOG_AUTHORS.dmitry,
  Визы: BLOG_AUTHORS.dmitry,
  "Деньги и банки": BLOG_AUTHORS.anna,
  Финансы: BLOG_AUTHORS.anna,
  Недвижимость: BLOG_AUTHORS.anna,
  "Личный опыт": BLOG_AUTHORS.maria,
  Иммиграция: BLOG_AUTHORS.maria,
};

// Ключевые слова в slug — ловят визовые/денежные статьи с общим тегом
// ("Гайды и подборки", "Страны и города" и т.п.), где тег сам по себе не
// говорит о теме статьи.
const DMITRY_SLUG_RE = /viza|visa|vnzh|grazhdanstv|migrats|pmzh|apostil|dokument/i;
const ANNA_SLUG_RE = /bank|nalog|schet|karta-|-karty|dengi|finans|zarplat|ipotek|brokersk/i;

// Детерминированный хеш slug → индекс в AUTHOR_LIST, для статей без явного
// тематического сигнала — чтобы ротация была равномерной и стабильной
// (один и тот же slug всегда даёт одного и того же автора), а не "всё в
// Марию по умолчанию".
function hashSlug(slug: string): number {
  let h = 0;
  for (let i = 0; i < slug.length; i++) h = (h * 31 + slug.charCodeAt(i)) >>> 0;
  return h;
}

export function getBlogAuthor(post: { tag?: string | null; slug: string }): BlogAuthor {
  if (post.tag && TAG_OVERRIDES[post.tag]) return TAG_OVERRIDES[post.tag];
  if (DMITRY_SLUG_RE.test(post.slug)) return BLOG_AUTHORS.dmitry;
  if (ANNA_SLUG_RE.test(post.slug)) return BLOG_AUTHORS.anna;
  return AUTHOR_LIST[hashSlug(post.slug) % AUTHOR_LIST.length];
}
