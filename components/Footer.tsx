import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Logo } from "@/components/Logo";

export async function Footer() {
  const t = await getTranslations("footer");
  const tn = await getTranslations("nav");
  const year = new Date().getFullYear();

  const navLinks = [
    { href: "/search", label: tn("cities") },
    { href: "/countries", label: tn("countries") },
    { href: "/quiz", label: tn("quiz") },
    { href: "/rating", label: tn("rating") },
    { href: "/compare", label: tn("compare") },
    { href: "/checklist", label: tn("checklist") },
    { href: "/blog", label: tn("blog") },
    { href: "/news", label: tn("news") },
    { href: "/favorites", label: tn("favorites") },
  ];
  const projectLinks = [
    { href: "/about", label: t("about") },
    { href: "/tariffs", label: t("tariffs") },
    { href: "/embed", label: t("embed") },
    { href: "/offer", label: t("offer") },
    { href: "/privacy", label: t("privacy") },
    { href: "/contacts", label: t("contacts") },
  ];
  // Все 13 подборок /list (было 14 до 2026-11-16 — razvedka-pered-pereezdom
  // слита в статью блога, см. lib/lists.ts и proxy.ts listRedirectsMap).
  // До 07.09.2026 здесь было только 5 — на остальные девять не вело ни
  // одной внутренней ссылки, и поисковик доходил до них фактически только
  // через sitemap.
  const listLinks = [
    { href: "/list/samye-deshevye", label: t("listCheapest") },
    { href: "/list/do-50000-rubley", label: t("listBudget") },
    { href: "/list/do-80000-rubley", label: t("listBudget80") },
    { href: "/list/dlya-zimovki", label: t("listWinter") },
    { href: "/list/teplye-strany", label: t("listWarm") },
    { href: "/list/u-morya", label: t("listSeaside") },
    { href: "/list/dlya-udalenki", label: t("listRemote") },
    { href: "/list/dlya-ayti", label: t("listIt") },
    { href: "/list/prostoy-pereezd", label: t("listEasy") },
    { href: "/list/bezvizovye", label: t("listVisaFree") },
    { href: "/list/evropa", label: t("listEurope") },
    { href: "/list/s-detmi", label: t("listKids") },
    { href: "/list/dlya-pensionerov", label: t("listSeniors") },
  ];

  const columns = [
    { title: t("colNav"), links: navLinks },
    { title: t("colLists"), links: listLinks },
    { title: t("colProject"), links: projectLinks },
  ];

  const logoBlock = (
    <div>
      <Link href="/" className="inline-block mb-4 group w-fit">
        <Logo variant="horizontal" size="md" withHover />
      </Link>
      <p className="text-brandy/70 text-sm max-w-xs leading-relaxed">
        {t("tagline")}
      </p>
    </div>
  );

  return (
    <footer
      className="relative border-t hairline mt-16 md:mt-24"
      style={{ paddingBottom: "var(--sticky-bar-height, 0px)" }}
    >
      <div className="max-w-6xl mx-auto px-5 sm:px-6 py-10 md:py-16">

        {/* Десктоп: логотип + 3 колонки в одной сетке */}
        <div className="hidden md:grid md:grid-cols-[1.5fr,repeat(3,1fr)] md:gap-10">
          {logoBlock}
          {columns.map((col) => (
            <div key={col.title}>
              <div className="text-cream/80 text-xs uppercase tracking-[0.18em] mb-4">{col.title}</div>
              <ul className="space-y-1">
                {col.links.map((l) => (
                  <li key={l.href}>
                    {/* block + py-2: было просто inline-текстом ~17px
                        высотой — ниже минимума 24×24px для нажимаемых
                        элементов (аудит вёрстки, п.21). space-y на <ul>
                        уменьшен с 2.5 до 1 — визуальный интервал теперь
                        даёт сам py-2 внутри ссылки, а не доп. gap сверху. */}
                    <Link href={l.href} className="flex items-center min-h-[44px] py-2 text-brandy/80 hover:text-copper text-sm transition">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Мобиль: логотип сверху, затем 2 колонки */}
        <div className="md:hidden">
          <div className="mb-6">{logoBlock}</div>
          <div className="grid grid-cols-2 gap-x-4 gap-y-6">
            {columns.map((col) => (
              <div key={col.title}>
                <div className="text-cream/80 text-[10px] uppercase tracking-[0.18em] mb-2">{col.title}</div>
                <ul>
                  {col.links.map((l) => (
                    <li key={l.href}>
                      {/* block + py-1.5: минимум 24px кликабельной высоты
                          на мобиле вместо ~17px у обычного строчного текста
                          (аудит вёрстки, п.21). */}
                      <Link href={l.href} className="flex items-center min-h-[44px] py-1.5 text-brandy/80 hover:text-copper text-xs transition">
                        {l.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2 pt-6 mt-6 border-t hairline text-[11px] text-brandy/55">
          <p>{t("rights", { year })}</p>
          <p style={{ overflowWrap: "anywhere" }}>
            {t("legal")}
            <Link href="/contacts" className="inline-flex items-center min-h-[44px] hover:text-copper transition">
              {t("requisites")}
            </Link>
          </p>
        </div>
      </div>
    </footer>
  );
}
