// R-32: классификация внешних ссылок для rel и пометки «Реклама».

function parseUrl(href: string): URL | null {
  try {
    const url = new URL(href);
    return url.protocol === "http:" || url.protocol === "https:" ? url : null;
  } catch {
    return null;
  }
}

/** Партнерская ссылка Cherehapa: домен cherehapa.ru с параметром partner/partnerId. */
export function isCherehapaPartnerLink(href: string): boolean {
  const url = parseUrl(href);
  if (!url) return false;
  const isCherehapa = /(^|\.)cherehapa\.ru$/.test(url.hostname);
  return isCherehapa && (url.searchParams.has("partner") || url.searchParams.has("partnerId"));
}

// Доменные метки gov / gob / gouv (в том числе nalog.gov.ru, travel.state.gov),
// национальные зоны go.xx и явный список ведомств без такой метки.
const OFFICIAL_HOST_PATTERNS: readonly RegExp[] = [
  /(^|\.)(gov|gob|gouv)(\.[a-z]{2})?$/,
  /\.go\.(jp|th|kr|id|ke|tz|cr)$/,
  /(^|\.)kdmid\.ru$/,
  /(^|\.)mid\.ru$/,
  /^(www\.)?e-visa\.al$/,
];

/** Официальный государственный источник: на такие ссылки nofollow не ставим. */
export function isOfficialSource(href: string): boolean {
  const url = parseUrl(href);
  return url !== null && OFFICIAL_HOST_PATTERNS.some((re) => re.test(url.hostname));
}

/** rel для ссылки на источник: официальные без nofollow, остальные с ним. */
export function sourceLinkRel(href: string): string {
  return isOfficialSource(href) ? "noopener noreferrer" : "noopener noreferrer nofollow";
}
