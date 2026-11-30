import { Link } from "@/i18n/navigation";

export type Crumb = { name: string; href?: string };

const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://relocost.ru"
).replace(/\/$/, "");

export function Breadcrumbs({ items }: { items: Crumb[] }) {
  const schema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((c, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: c.name,
      ...(c.href ? { item: `${SITE_URL}${c.href}` } : {}),
    })),
  };

  return (
    <nav
      aria-label="Хлебные крошки"
      className="max-w-6xl mx-auto px-6 pt-6 text-sm text-brandy/60"
    >
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
      />
      <ol className="flex flex-wrap items-center gap-1.5">
        {items.map((c, i) => (
          // min-w-0 — без него flex-item по умолчанию не может сжаться уже
          // своего содержимого (min-width: auto), и длинный последний крумб
          // (часто это весь H1 страницы, см. заголовки /list/[slug]) рискует
          // вытолкнуть <ol> шире вьюпорта вместо переноса текста — сайтвайд
          // риск горизонтального скролла на мобильном (аудит 2026-11-16).
          <li key={i} className="flex items-center gap-1.5 min-w-0">
            {c.href ? (
              <Link
                href={c.href}
                className="hover:text-copper transition break-words"
              >
                {c.name}
              </Link>
            ) : (
              <span
                className="text-brandy/80 break-words min-w-0"
                aria-current="page"
              >
                {c.name}
              </span>
            )}
            {i < items.length - 1 && (
              <span className="text-brandy/30" aria-hidden>
                /
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
