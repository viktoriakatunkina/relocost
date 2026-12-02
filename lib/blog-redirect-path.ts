// Путь назначения для записи config/blog-redirects.json. Чистая функция без
// зависимостей: используется в proxy.ts (Edge Runtime).
//
// Значение без «/» в начале — slug статьи (/blog/<slug>). Значение с «/» —
// полный путь без локали (R-11: мертвые цели ведут на /city, /country,
// /compare). Префикс /en|/uz исходного адреса сохраняется в обоих случаях.
export function blogRedirectPath(target: string, locale?: string): string {
  const path = target.startsWith("/") ? target : `/blog/${target}`;
  return locale ? `/${locale}${path}` : path;
}
