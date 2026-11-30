import type { CityContent } from "@/lib/cities-content";
import { typo } from "@/lib/typography";
import { firstRubEquivalent, RUB_RATE_FOOTNOTE } from "@/lib/currency";

// #13: «Районы для жизни» — где селиться, характер района, аренда-ориентир, кому.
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

      {/* Мобиль: 2 строки, листается вбок свайпом — раньше все районы шли
          одной колонкой на весь экран, приходилось долго скроллить вниз
          (2026-09-10). Десктоп — прежняя вертикальная сетка в 2 колонки. */}
      <div className="max-w-6xl mx-auto px-6 md:grid md:grid-cols-2 md:gap-5">
        <div className="grid grid-rows-2 grid-flow-col auto-cols-[78%] sm:auto-cols-[46%] gap-4 overflow-x-auto snap-x snap-mandatory pb-2 -mx-6 px-6 scroll-px-6 md:contents md:gap-0 md:mx-0 md:px-0 md:overflow-visible scrollbar-none">
        {districts.map((d) => (
          <div
            key={d.name}
            className="snap-center shrink-0 p-6 md:p-7 rounded-3xl bg-surface border hairline transition hover:border-copper/30"
          >
            <div className="flex items-start justify-between gap-3 mb-3">
              <h3 className="font-serif text-2xl text-cream">{d.name}</h3>
              <span className="shrink-0 text-right">
                <span className="block text-copper text-sm font-semibold whitespace-nowrap">
                  {d.rent}
                </span>
                {(() => {
                  const rub = firstRubEquivalent(d.rent);
                  return rub ? (
                    <span className="block text-brandy/75 text-xs whitespace-nowrap mt-0.5">
                      {rub}
                    </span>
                  ) : null;
                })()}
              </span>
            </div>
            <p className="text-brandy/85 leading-relaxed mb-4 text-pretty">
              {typo(d.vibe)}
            </p>
            <p className="text-sm text-brandy/65">
              <span className="text-brandy/75 uppercase tracking-[0.14em] text-[11px]">
                Кому подходит:{" "}
              </span>
              {typo(d.for_whom)}
            </p>
          </div>
        ))}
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
