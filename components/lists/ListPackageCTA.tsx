import { Link } from "@/i18n/navigation";
import { CITY_PACKAGES } from "@/lib/packages";

// CTA-блок с прямым переходом к оплате первого города подборки.
//
// Зачем: до 2026-11-16 на /list/[slug] не было НИ ОДНОГО упоминания пакетов
// или цены — монетизация шла только через то, что пользователь сам дойдет
// до карточки города → откроет /city/[slug] → там увидит пейвол. Это два
// лишних клика без единого объяснения, зачем платить. Блок встает между
// интро/tips и гридом городов, чтобы предложение было видно ДО того, как
// пользователь начнет разглядывать карточки.
//
// Ссылка ведет на /city/[slug]#prices — якорь уже существует на странице
// города (components/city/PricesTable.tsx, id="prices", scroll-mt
// настроен) и находится в "денежной зоне" рядом с пейволом, а не в начале
// страницы.
const MIN_PRICE = Math.min(
  CITY_PACKAGES.places.price,
  CITY_PACKAGES.budget.price,
  CITY_PACKAGES.bundle.price,
);

export function ListPackageCTA({
  firstCitySlug,
  firstCityName,
}: {
  firstCitySlug: string;
  firstCityName: string;
}) {
  return (
    <section className="max-w-6xl mx-auto px-6 pt-6">
      <div
        className="rounded-2xl border border-copper/60 px-5 py-5 flex flex-col sm:flex-row sm:items-center gap-4"
        style={{
          background:
            "linear-gradient(135deg, rgba(232,155,110,0.18) 0%, rgba(232,155,110,0.06) 100%)",
        }}
      >
        <div className="flex-1">
          <p className="font-serif text-lg md:text-xl text-cream leading-tight mb-1.5">
            Нашли свой город в списке?
          </p>
          <p className="text-brandy/80 text-sm">
            Разверните точный бюджет — аренда, продукты, транспорт, разбивка
            по категориям — за {MIN_PRICE} ₽, вместо того чтобы собирать
            цифры по форумам вручную.
          </p>
        </div>
        <Link
          href={`/city/${firstCitySlug}#prices`}
          className="shrink-0 inline-flex items-center gap-2 px-6 py-3 rounded-pill bg-copper text-pine-tree font-bold text-sm hover:bg-pale-copper hover:shadow-glow transition whitespace-nowrap"
        >
          Открыть отчет по {firstCityName}
          <span aria-hidden>→</span>
        </Link>
      </div>
    </section>
  );
}
