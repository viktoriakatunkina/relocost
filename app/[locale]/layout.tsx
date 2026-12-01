import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { Manrope, Cormorant_Garamond } from "next/font/google";
import { NextIntlClientProvider, hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import Script from "next/script";
import "../globals.css";
import { Header } from "@/components/Header";
import { FavoritesLimitModal } from "@/components/FavoritesLimitModal";
import { YandexMetrika } from "@/components/YandexMetrika";
import { CookieBanner } from "@/components/CookieBanner";
import { BackToTop } from "@/components/BackToTop";
import { routing } from "@/i18n/routing";
import { getSiteStats } from "@/lib/site-stats";
import { OG_LOCALE, buildOgImage } from "@/lib/i18n-seo";
import { localizedPageMeta } from "@/lib/page-meta";

const manrope = Manrope({
  subsets: ["latin", "cyrillic"],
  variable: "--font-manrope",
  display: "swap",
});

const cormorant = Cormorant_Garamond({
  subsets: ["latin", "cyrillic"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-cormorant",
  display: "swap",
});

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://relocost.ru";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata(
  props: {
    params: Promise<{ locale: string }>;
  }
): Promise<Metadata> {
  const params = await props.params;
  const locale = hasLocale(routing.locales, params.locale)
    ? params.locale
    : routing.defaultLocale;
  const { cityCount } = await getSiteStats();
  const byCities = `${cityCount} городам России и зарубежья`;
  const descFull = `Считаем реальный бюджет на жизнь в любом городе: аренда, еда, транспорт, виза. Цены, отзывы и гайды по ${byCities}.`;
  const descShort = `Считаем реальный бюджет на жизнь в любом городе. Цены, отзывы и гайды по ${byCities}.`;
  // R-26: для en/uz — переведённые title/description (раньше были русскими
  // при html lang=en/uz). Для ru lm === null, тексты не меняются.
  const lm = localizedPageMeta("site", locale, { cityCount });
  const siteTitle = lm?.title ?? "Relocost — калькулятор стоимости жизни для переезжающих";
  return {
    metadataBase: new URL(SITE_URL),
    title: {
      default: siteTitle,
      template: "%s",
    },
    description: lm?.description ?? descFull,
    applicationName: "Relocost",
    authors: [{ name: "Relocost" }],
    keywords: [
      "стоимость жизни",
      "калькулятор переезда",
      "релокация",
      "переезд за границу",
      "сколько стоит жить",
      "виза для россиян",
    ],
    openGraph: {
      type: "website",
      locale: OG_LOCALE[locale],
      url: locale === routing.defaultLocale ? SITE_URL : `${SITE_URL}/${locale}`,
      siteName: "Relocost",
      title: siteTitle,
      description: lm?.ogDescription ?? descShort,
      // images — явно (не через автоматическую файловую конвенцию
      // opengraph-image.tsx): см. комментарий у buildOgImage() в
      // lib/i18n-seo.ts про баг с литеральным /ru/ в сгенерированном URL.
      // Это дефолтная картинка главной — страницы, у которых своя
      // generateMetadata задаёт собственный openGraph (city/country/blog/
      // compare/rating и т.п.), её не используют: тот объект заменяет этот
      // целиком, включая images.
      images: [buildOgImage("/", locale, siteTitle)],
    },
    twitter: {
      card: "summary_large_image",
      title: siteTitle,
      description: lm?.ogDescription ?? descShort,
      images: [buildOgImage("/", locale, siteTitle)],
    },
    // Явный icons-блок убран 2026-08-24: он дублировал и конфликтовал с
    // автоматическими App Router иконками (app/favicon.ico, app/icon.svg,
    // app/apple-icon.tsx). Из-за этого в <head> одновременно оказывалось
    // 7 разных <link rel="icon"> — часть от СТАРОГО дизайна (тёмно-зелёный
    // фон, public/logo/favicon-*.png образца 3 июля), часть от НОВОГО
    // (медный фон, редизайн 16 августа) — браузер непредсказуемо выбирал
    // между ними, из-за чего вкладка "то новая, то старая" иконка.
    // Теперь единственный источник — файлы app/favicon.ico + app/icon.svg +
    // app/apple-icon.tsx (все актуализированы на новый дизайн), Next.js сам
    // генерирует консистентные <link> без дублей.
    // R-50: явный robots index,follow убран. Это поведение по умолчанию, а на
    // 404 Next.js сам добавляет <meta name="robots" content="noindex"> — вместе
    // с этим блоком в <head> оказывалось два противоречащих robots. Страницы,
    // которым нужен noindex, задают его в собственных metadata.
    verification: {
      yandex: "e9e4f69e85d03419",
      google: "541d60920356a58a",
    },
  };
}

export const viewport: Viewport = {
  themeColor: "#202808",
  width: "device-width",
  initialScale: 1,
};

export default async function LocaleLayout(
  props: Readonly<{
    children: React.ReactNode;
    params: Promise<{ locale: string }>;
  }>
) {
  const params = await props.params;

  const { children } = props;

  const { locale } = params;
  if (!hasLocale(routing.locales, locale)) notFound();

  // SSG-совместимость: фиксируем локаль запроса для статической отрисовки.
  setRequestLocale(locale);

  const t = await getTranslations("common");

  return (
    <html lang={locale}>
      <body
        className={`${manrope.variable} ${cormorant.variable} antialiased`}
      >
        {/* Skip-to-content (WCAG 2.4.1 Bypass Blocks): без неё клавиатура/
            скринридер вынуждены проходить весь Header на каждой из 2000+
            страниц, чтобы добраться до контента. Видна только при фокусе
            (Tab с начала страницы) — остальным пользователям не мешает. */}
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:bg-pine-tree focus:text-brandy focus:px-4 focus:py-2 focus:rounded"
        >
          {t("skipToContent")}
        </a>
        <NextIntlClientProvider>
          <Header />
          {/* В обычном потоке сразу под header (не fixed) — раньше баннер
              был fixed bottom-0, как и StickyBar/CountryStickyBar (freemium-
              CTA), и полностью перекрывал кнопку покупки на каждом первом
              визите (P1 продуктового аудита). */}
          <CookieBanner />
          {children}
          <BackToTop />
          <FavoritesLimitModal />
        </NextIntlClientProvider>
        <YandexMetrika />
        {/* Travelpayouts Drive — обновлённый код установки (2026-09-09,
            старый маркер 747642 не прошёл проверку Travelpayouts, они
            выдают новый уникальный код на верификацию установки). */}
        <Script
          id="tp-drive"
          strategy="afterInteractive"
          data-noptimize="1"
          data-cfasync="false"
          data-wpfc-render="false"
          data-no-defer="1"
          data-cmp-ab="2"
        >
          {`(function () {
              var script = document.createElement("script");
              script.async = 1;
              script.setAttribute("data-cmp-ab","2");
              script.src = 'https://emrld.ltd/NTQ3MjQ1.js?t=547245';
              document.head.appendChild(script);
          })();`}
        </Script>
      </body>
    </html>
  );
}
