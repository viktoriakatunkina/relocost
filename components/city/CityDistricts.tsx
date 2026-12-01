import type { CityContent } from "@/lib/cities-content";
import { typo } from "@/lib/typography";
import { firstRubEquivalent, RUB_RATE_FOOTNOTE } from "@/lib/currency";

// #13: «Районы для жизни» — где селиться, характер района, аренда-ориентир, кому.
// R-30: оформлено как <table> (см. комментарий ниже).
export function CityDistricts({
  districts,
}: {
  districts?: CityContent["districts"];
}) {
  if (!districts?.length) return null;

  // Аренда в тексте — в $/€, весь остальной сайт — в ₽. Дописываем рублёвый
  // ориентир рядом с исходной суммой (lib/currency.ts), не заменяя её.
  const hasCurrencyHint = districts.some((d) => /[$€]/.test(d.rent));

  return (
    <section className="pt-14 md:pt-20">
      <div className="max-w-6xl mx-auto px-6">
        <span className="eyebrow">Где жить</span>
        <h2 className="font-serif text-3xl md:text-5xl text-cream mt-6 mb-10">
          Районы для жизни
        </h2>
      </div>

      {/* R-30 (SEO-аудит 2026-11-30): районы и аренда — семантическая <table>
          вместо карточек (caption, thead, th scope). Те же поля контента:
          название, ориентир аренды, характер, кому подходит; новых данных нет.
          На узких экранах таблица листается ВНУТРИ своего контейнера
          (overflow-x-auto), страница горизонтально не скроллится. */}
      <div className="max-w-6xl mx-auto px-6">
        <div className="overflow-x-auto rounded-3xl bg-surface border hairline">
          <table className="w-full min-w-[640px] text-left border-collapse">
            <caption className="sr-only">
              Районы для жизни: ориентир аренды в месяц, характер района и кому он подходит
            </caption>
            <thead>
              <tr className="text-brandy/60 text-xs uppercase tracking-wider border-b hairline">
                <th scope="col" className="px-5 py-3 font-medium">Район</th>
                <th scope="col" className="px-5 py-3 font-medium whitespace-nowrap">Аренда в месяц</th>
                <th scope="col" className="px-5 py-3 font-medium">Характер района</th>
                <th scope="col" className="px-5 py-3 font-medium">Кому подходит</th>
              </tr>
            </thead>
            <tbody>
              {districts.map((d) => {
                const rub = firstRubEquivalent(d.rent);
                return (
                  <tr key={d.name} className="border-b border-dingley/20 last:border-0 align-top hover:bg-cream/[0.03] transition">
                    <th scope="row" className="px-5 py-4 font-serif text-xl text-cream font-normal">
                      {d.name}
                    </th>
                    <td className="px-5 py-4 whitespace-nowrap">
                      <span className="block text-copper text-sm font-semibold">{d.rent}</span>
                      {rub ? (
                        <span className="block text-brandy/75 text-xs mt-0.5">{rub}</span>
                      ) : null}
                    </td>
                    <td className="px-5 py-4 text-brandy/85 leading-relaxed text-sm text-pretty">
                      {typo(d.vibe)}
                    </td>
                    <td className="px-5 py-4 text-brandy/75 leading-relaxed text-sm text-pretty">
                      {typo(d.for_whom)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {hasCurrencyHint && (
        <p className="max-w-6xl mx-auto px-6 text-brandy/75 text-xs mt-5 text-pretty">
          {RUB_RATE_FOOTNOTE}
        </p>
      )}
    </section>
  );
}
