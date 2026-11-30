import { typo } from "@/lib/typography";

export type WhyMoveTile = { label: string; value: string };

// Секция 04 «Стоит ли переезжать»: лид (рендерится отдельно через Prose) +
// 4 карточки-факта + «Почему едут» / «На что обратить внимание» (повторяет
// структуру боевого CitySummary.tsx — лид собран из тех же реальных данных,
// lib/city-verdict.ts, не придуман заново).
export function WhyMoveTiles({
  tiles,
  prosLine,
  consLine,
}: {
  tiles: WhyMoveTile[];
  prosLine?: string | null;
  consLine?: string | null;
}) {
  return (
    <div>
      <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
        {tiles.map((t) => (
          <div key={t.label} className="rounded-2xl bg-rd-card border border-rd-line p-4 flex flex-col gap-1.5">
            <dt className="text-rd-muted text-[14px] uppercase tracking-[0.12em]">{t.label}</dt>
            <dd className="text-rd-ink text-sm leading-snug [text-wrap:pretty]">{typo(t.value)}</dd>
          </div>
        ))}
      </dl>
      {(prosLine || consLine) && (
        <div className="grid md:grid-cols-2 gap-4">
          {prosLine && (
            <p className="text-sm text-rd-ink-soft rounded-2xl bg-rd-good-bg/70 border border-rd-good/20 p-4">
              <span className="text-rd-good font-semibold">Почему едут: </span>
              {typo(prosLine)}
            </p>
          )}
          {consLine && (
            <p className="text-sm text-rd-ink-soft rounded-2xl bg-rd-bad-bg/70 border border-rd-bad/20 p-4">
              <span className="text-rd-bad font-semibold">На что обратить внимание: </span>
              {typo(consLine)}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
