export type City = {
  id: string;
  name_ru: string;
  name_en: string;
  slug: string;
  country_ru: string;
  country_en: string;
  country_slug: string;
  flag_emoji: string | null;
  population: string | null;
  climate: string | null;
  language: string | null;
  currency: string | null;
  flight_from_moscow: string | null;
  is_foreign: boolean;
  difficulty_score: number | null;
  is_popular: boolean;
  seo_title: string | null;
  seo_description: string | null;
  intro_text: string | null;
  lat: number | null;
  lng: number | null;
  unsplash_photo_id: string | null;
  unsplash_url: string | null;
  // Локальный URL hero-фото в Supabase Storage (доступен с RU-VPS, в отличие
  // от images.unsplash.com). Фолбэк — unsplash_url. См. lib/photo.ts.
  // optional: до применения миграции 202606111200 колонки в выборке нет.
  image_url?: string | null;
  unsplash_author_name: string | null;
  unsplash_author_url: string | null;
  gallery: GalleryPhoto[] | null;
};

// Фото в галерее «<город> в кадрах». Хранится в cities.gallery (jsonb-массив).
// u — base URL Unsplash, n — имя автора, h — ссылка на профиль автора.
export type GalleryPhoto = {
  u: string;
  n: string;
  h: string;
};

export type Price = {
  id: string;
  city_id: string;
  category: PriceCategory;
  item_name_ru: string;
  price_min: number;
  price_max: number;
  is_premium: boolean;
  /** timestamptz строки (триггер set_updated_at); опционально — не у всех источников. */
  updated_at?: string | null;
};

export type PriceCategory =
  | "rent"
  | "food"
  | "transport"
  | "utilities"
  | "cafe"
  | "health"
  | "entertainment"
  // 5 новых категорий (правка 3, 2026-09-29) — только в детальной таблице
  // цен платного отчёта, в формулу monthly_from (lib/city-budget.ts) НЕ
  // входят (решение Виктории: не раздувать главную цифру бюджета без
  // пересчёта и переобъяснения пользователям задним числом).
  | "communication"
  | "clothing"
  | "sports"
  | "kids"
  | "beauty";

export type CityWithMinRent = City & { min_rent: number };

// Город с минимальной арендой и оценкой экономичного месячного бюджета «от»
// (аренда на окраине + продукты + проездной + ЖКХ/интернет/мобильная).
export type CityWithBudget = CityWithMinRent & { monthly_from: number };
