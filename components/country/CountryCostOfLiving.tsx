import { Link } from "@/i18n/navigation";
import { formatRub } from "@/lib/cities";
import { cityIn } from "@/lib/city-prepositional";
import type { CountryCost } from "@/lib/country-cost";

// Главный блок страницы страны: отвечает на запрос «стоимость жизни в <стране>
// 2026» / «сколько стоит жить в <стране>» — тот самый интент, который
// Яндекс.Suggest отдает на уровне СТРАН, а не городов. До появления этого
// блока страница страны не показывала ни одной цифры бюджета.
//
// Порядок внутри блока рассчитан на быстрый ответ в выдаче: сначала таблица
// «сколько нужно в месяц» (одному / паре / семье), затем разбор по категориям,
// затем разброс по городам с ссылками на их страницы.

export type CountryCostLabels = {
  title: string;
  subtitle: string;
  colBudget: string;
  colEconomy: string;
  colComfort: string;
  rowSolo: string;
  rowCouple: string;
  rowFamily: string;
  categoriesTitle: string;
  colCategory: string;
  colMedian: string;
  colCities: string;
  byCityTitle: string;
  colCity: string;
  colRent: string;
  colMonthly: string;
  methodTitle: string;
  method: string;
  costNoteTitle: string;
};

/** CTA на «рассчитать точный бюджет для конкретного города» сразу под
 *  агрегатом страны — см. тип ниже и комментарий у места рендера. */
export type CountryCostCta = {
  citySlug: string;
  cityName: string;
  /** Экономный месяц на одного по этому городу, ₽. Не передан — кнопка
   *  без цифры (когда у города нет полного набора категорий цен и цифру
   *  давать нечестно, см. комментарий в app/[locale]/country/[slug]/page.tsx). */
  monthly?: number;
};

export function CountryCostOfLiving({
  cost,
  labels,
  summary,
  costNote,
  cta,
  updatedDate,
}: {
  cost: CountryCost;
  labels: CountryCostLabels;
  summary: string[];
  /** Ручной абзац из COUNTRY_CONTENT.cost_note — контекст, которого нет в цифрах. */
  costNote?: string;
  cta?: CountryCostCta;
  /** «DD.MM.YYYY» — та же дата, что в бейдже источника данных. */
  updatedDate?: string;
}) {
  // Комфортный бюджет пары/семьи оцениваем той же надбавкой, что и для одного
  // (отношение комфорт/эконом), чтобы не заводить второй набор множителей.
  const comfortRatio = cost.monthlySolo > 0 ? cost.monthlyComfort / cost.monthlySolo : 1.4;
  const rows = [
    { label: labels.rowSolo, economy: cost.monthlySolo, comfort: cost.monthlyComfort },
    { label: labels.rowCouple, economy: cost.monthlyCouple, comfort: Math.round(cost.monthlyCouple * comfortRatio) },
    { label: labels.rowFamily, economy: cost.monthlyFamily, comfort: Math.round(cost.monthlyFamily * comfortRatio) },
  ];

  return (
    <section className="max-w-6xl mx-auto px-6 pt-12 md:pt-20">
      <h2 className="font-serif text-3xl md:text-4xl text-cream mb-3">{labels.title}</h2>
      <p className="text-brandy/70 mb-8 max-w-3xl">{labels.subtitle}</p>

      {/* Быстрый ответ: сколько нужно в месяц по составу семьи */}
      {/* R-30: семантическая <table> вместо сетки div (caption, thead, th scope) */}
      <div className="rounded-2xl bg-surface border hairline overflow-x-auto mb-10">
        <table className="w-full min-w-[320px] text-left border-collapse">
          <caption className="sr-only">
            {labels.title}. Суммы в рублях в месяц{updatedDate ? `, данные на ${updatedDate}` : ""}
          </caption>
          <thead>
            <tr className="text-brandy/60 text-xs uppercase tracking-wider border-b hairline">
              <th scope="col" className="px-4 sm:px-5 py-3 font-medium">{labels.colBudget}</th>
              <th scope="col" className="px-3 py-3 font-medium text-right">{labels.colEconomy}</th>
              <th scope="col" className="px-4 sm:px-5 py-3 font-medium text-right">{labels.colComfort}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={r.label} className="border-b border-dingley/20 last:border-0">
                <th scope="row" className="px-4 sm:px-5 py-4 text-brandy/90 text-sm md:text-base font-normal">
                  {r.label}
                </th>
                <td className={`px-3 py-4 text-right tabular-nums whitespace-nowrap ${i === 0 ? "text-copper font-semibold text-lg" : "text-cream"}`}>
                  {formatRub(r.economy)}
                </td>
                <td className="px-4 sm:px-5 py-4 text-right tabular-nums whitespace-nowrap text-cream/80">
                  {formatRub(r.comfort)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {summary.map((p, i) => (
        <p key={i} className="text-brandy/85 leading-relaxed mb-4 max-w-3xl">
          {p}
        </p>
      ))}

      {/* CTA на точный расчёт по городу — SEO-аудит 2026-11-16 нашёл, что
          раздел /country/* давал трафик (143 визита/60 дней на 49 из 102
          страниц), но 0 package_click и 0 payment_success: цифры бюджета на
          странице страны ЕСТЬ (эта секция), но дальше них единственным
          переходом к городу была строка в таблице ниже или карточка города —
          без явного призыва к действию. Здесь — прямая кнопка с конкретной
          цифрой сразу после абзаца, который её называет в прозе. */}
      {cta && (
        <div className="mb-10 rounded-2xl border border-copper/30 bg-copper/5 px-5 py-5 md:px-6 md:py-6 max-w-3xl flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-6">
          <p className="text-brandy/90 leading-relaxed flex-1">
            {cta.monthly
              ? `Экономный месяц ${cityIn(cta.citySlug, cta.cityName)} обходится в среднем в ${formatRub(cta.monthly)} — но точная цифра зависит от района и образа жизни.`
              : `Цифры выше — медиана по стране. Точный бюджет зависит от конкретного города.`}
          </p>
          <Link
            href={`/city/${cta.citySlug}#calculator`}
            className="shrink-0 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-pill bg-copper text-pine-tree font-semibold text-sm whitespace-nowrap hover:bg-brandy transition"
          >
            {cta.cityName} — рассчитать точный бюджет
            <span aria-hidden>→</span>
          </Link>
        </div>
      )}

      {/* Что двигает бюджет именно здесь — единственный неавтоматический абзац
          блока. Выделен рамкой, потому что это самая полезная часть для того,
          кто уже увидел цифры и хочет понять, чего в них не хватает. */}
      {costNote && (
        <div className="mt-6 rounded-2xl border-l-2 border-copper/50 bg-surface/60 px-5 py-4 max-w-3xl">
          <p className="text-copper text-xs uppercase tracking-wider mb-2">
            {labels.costNoteTitle}
          </p>
          <p className="text-brandy/85 leading-relaxed">{costNote}</p>
        </div>
      )}

      {/* Разбор по категориям — медианы по городам страны */}
      <h3 className="font-serif text-2xl md:text-3xl text-cream mt-12 mb-6">{labels.categoriesTitle}</h3>
      <div className="rounded-2xl bg-surface border hairline overflow-x-auto">
        <table className="w-full min-w-[320px] text-left border-collapse">
          <caption className="sr-only">
            {labels.categoriesTitle}. Медианы по городам страны, рубли в месяц
          </caption>
          <thead>
            <tr className="text-brandy/60 text-xs uppercase tracking-wider border-b hairline">
              <th scope="col" className="px-4 sm:px-5 py-3 font-medium">{labels.colCategory}</th>
              <th scope="col" className="px-3 py-3 font-medium text-right">{labels.colMedian}</th>
              <th scope="col" className="px-4 sm:px-5 py-3 font-medium text-right">{labels.colCities}</th>
            </tr>
          </thead>
          <tbody>
            {/* Ноль в медиане = «нет данных по категории» — строку не показываем (R-23). */}
            {cost.lines.filter((l) => l.value > 0).map((l) => (
              <tr key={l.key} className="border-b border-dingley/20 last:border-0">
                <th scope="row" className="px-4 sm:px-5 py-4 text-brandy/90 text-sm md:text-base font-normal">
                  {l.label}
                </th>
                <td className="px-3 py-4 text-right tabular-nums whitespace-nowrap text-cream">{formatRub(l.value)}</td>
                <td className="px-4 sm:px-5 py-4 text-right tabular-nums text-brandy/50 text-sm">{l.cities}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Разброс по городам страны — перелинковка страна → города */}
      {cost.cities.length > 1 && (
        <>
          <h3 className="font-serif text-2xl md:text-3xl text-cream mt-12 mb-6">{labels.byCityTitle}</h3>
          <div className="rounded-2xl bg-surface border hairline overflow-x-auto">
            <table className="w-full min-w-[320px] text-left border-collapse">
              <caption className="sr-only">
                {labels.byCityTitle}. Рубли в месяц
              </caption>
              <thead>
                <tr className="text-brandy/60 text-xs uppercase tracking-wider border-b hairline">
                  <th scope="col" className="px-4 sm:px-5 py-3 font-medium">{labels.colCity}</th>
                  <th scope="col" className="px-3 py-3 font-medium text-right">{labels.colRent}</th>
                  <th scope="col" className="px-4 sm:px-5 py-3 font-medium text-right">{labels.colMonthly}</th>
                </tr>
              </thead>
              <tbody>
                {cost.cities.map((c) => (
                  <tr key={c.slug} className="border-b border-dingley/20 last:border-0">
                    <th scope="row" className="px-4 sm:px-5 py-4 font-normal">
                      <Link href={`/city/${c.slug}`} className="text-brandy/90 hover:text-copper transition text-sm md:text-base">
                        {c.name_ru}
                      </Link>
                    </th>
                    <td className="px-3 py-4 text-right tabular-nums whitespace-nowrap text-cream/80">
                      {c.rent > 0 ? formatRub(c.rent) : "—"}
                    </td>
                    <td className="px-4 sm:px-5 py-4 text-right tabular-nums whitespace-nowrap text-cream">
                      {formatRub(c.monthly)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      <details className="mt-6 group">
        <summary className="cursor-pointer text-brandy/60 text-sm hover:text-copper transition list-none [&::-webkit-details-marker]:hidden">
          {labels.methodTitle}
        </summary>
        <p className="text-brandy/60 text-sm leading-relaxed mt-3 max-w-3xl">{labels.method}</p>
      </details>
    </section>
  );
}
