import type { City } from "@/lib/types";
import { photoSrc } from "@/lib/photo";
import { dataUpdatedISO } from "@/components/DataSourceBadge";

const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://relocost.ru"
).replace(/\/$/, "");

export function CitySchema({
  city,
  pricesUpdatedAt,
}: {
  city: City;
  /** YYYY-MM-DD из latestUpdateISO(prices); null/undefined — фолбэк на константу. */
  pricesUpdatedAt?: string | null;
}) {
  const image = photoSrc(city.image_url, city.unsplash_url, { w: 1200, q: 80 });
  const pageUrl = `${SITE_URL}/city/${city.slug}`;

  const schema = {
    "@context": "https://schema.org",
    "@type": ["Place", "City"],
    name: city.name_ru,
    alternateName: city.name_en,
    url: pageUrl,
    description: city.intro_text ?? city.seo_description ?? undefined,
    image: image ?? undefined,
    geo:
      city.lat !== null && city.lng !== null
        ? {
            "@type": "GeoCoordinates",
            latitude: city.lat,
            longitude: city.lng,
          }
        : undefined,
    containedInPlace: {
      "@type": "Country",
      name: city.country_ru,
      alternateName: city.country_en,
    },
  };

  // GEO/AEO-аудит 2026-11-16: у Place/City формально нет dateModified в
  // спеке schema.org (поэтому не добавляем его в schema выше) — но дата
  // "Обновлено ..." всё равно видна пользователю на странице (DataSourceBadge),
  // просто не была выражена структурированно для краулеров/AI-движков.
  // Отдельный WebPage-блок с тем же @id, что и у страницы — технически
  // корректный способ это заявить без искажения спеки Place/City.
  const webPageSchema = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    "@id": pageUrl,
    url: pageUrl,
    name: city.name_ru,
    dateModified: dataUpdatedISO(pricesUpdatedAt),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(webPageSchema) }}
      />
    </>
  );
}
