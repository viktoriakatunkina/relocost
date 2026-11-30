import { Link } from "@/i18n/navigation";
import { CITY_ROUTES } from "@/lib/city-routes";
import { totalStopsCount, pluralPoints, pluralRoutes } from "@/lib/trip-format";
import { CITY_PACKAGES } from "@/lib/packages";

// Баннер «Маршруты на день»: фото + тёмная половина с бейджем «Первый
// маршрут бесплатно». Ссылка ведёт на реальную (боевую) /city/[slug]/trip —
// эта страница не редизайнится в рамках демо.
export function TripBanner({ slug, cityName }: { slug: string; cityName: string }) {
  const routes = CITY_ROUTES[slug];
  if (!routes || routes.length === 0) return null;
  const totalStops = totalStopsCount(routes);

  return (
    <Link
      href={`/city/${slug}/trip`}
      className="group block rounded-[24px] border-2 border-rd-copper-dark/35 bg-rd-card px-6 py-6 md:px-8 md:py-7 hover:border-rd-copper-dark/60 transition"
    >
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-5">
        <div className="min-w-0">
          <span className="inline-flex items-center gap-2 rounded-[100px] bg-rd-copper/15 border border-rd-copper/35 px-3 py-1 text-rd-copper-dark text-[14px] uppercase tracking-wider font-semibold mb-3">
            Первый маршрут бесплатно
          </span>
          <span className="block text-rd-ink font-prata text-2xl md:text-3xl leading-tight [text-wrap:pretty]">
            Маршруты на день по {cityName}
          </span>
          <span className="block text-rd-ink-soft text-sm md:text-base mt-2 leading-relaxed">
            {routes.length} {pluralRoutes(routes.length)}, {totalStops} {pluralPoints(totalStops)} — тайминг и цена каждого шага расписаны заранее.
          </span>
          <span className="block text-rd-muted text-sm mt-2">
            Остальные — вместе с пакетом «{CITY_PACKAGES.places.short}» ({CITY_PACKAGES.places.price} ₽) или «{CITY_PACKAGES.bundle.short}».
          </span>
        </div>
        <span className="shrink-0 inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-[100px] bg-rd-copper text-rd-ink font-semibold text-sm">
          Смотреть маршруты
        </span>
      </div>
    </Link>
  );
}
