import { defineRouting } from "next-intl/routing";

// Локали сайта. Фаза 1 мультиязычности (фундамент):
//   ru — основной язык, контент в БД пока только на русском (фолбэк).
//   en — английский, переведён интерфейс; контент — ru-фолбэк (кроме name_en).
//   uz — узбекский, переведён интерфейс; контент — ru-фолбэк.
//
// localePrefix: "as-needed" — у дефолтной локали (ru) НЕТ префикса в URL,
// поэтому уже проиндексированные русские страницы (/, /city/..., /blog/...)
// остаются по тем же адресам и SEO не ломается. У en/uz — префикс (/en, /uz).
export const locales = ["ru", "en", "uz"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "ru";

export const routing = defineRouting({
  locales,
  defaultLocale,
  localePrefix: "as-needed",
  // localeDetection отключаем: не хотим, чтобы Accept-Language молча
  // редиректил русскоязычного пользователя на /en. Язык выбирается явно
  // через переключатель в шапке. Дефолт для всех — ru без префикса.
  localeDetection: false,
  // R-09 (SEO-аудит 2026-11-30): HTTP-заголовок Link с hreflang en/uz/x-default
  // отдавался на 100 % проверенных страниц (блог 48/48, news 10/10, trip 15/15,
  // непереведённые города 15/15), хотя в HTML hreflang честно объявлен только
  // для реально переведённых локалей (buildAlternates в lib/i18n-seo.ts).
  // Заголовок и HTML противоречили друг другу; оставляем единственный источник
  // — HTML. Cookie NEXT_LOCALE тоже отключаем: язык определяется только по URL
  // (localeDetection выше выключен), а Set-Cookie на кешируемых страницах
  // мешал кешированию.
  alternateLinks: false,
  localeCookie: false,
});
