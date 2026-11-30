import { DIFFICULTY_LABELS, type CityContent } from "@/lib/cities-content";
import { SegmentScale } from "./SegmentScale";

function fillFor(v: number): string {
  if (v <= 2) return "bg-rd-good";
  if (v === 3) return "bg-rd-copper";
  return "bg-rd-bad";
}

// Секция 16 «Сложность переезда»: 5 строк со шкалой из 5 сегментов, пустые
// сегменты всегда видны.
export function DifficultyScales({ breakdown }: { breakdown: CityContent["difficulty_breakdown"] }) {
  const items = (Object.keys(breakdown) as Array<keyof typeof breakdown>).map((k) => ({
    key: k,
    label: DIFFICULTY_LABELS[k],
    value: breakdown[k],
  }));

  return (
    <div className="rounded-[22px] border border-rd-line bg-rd-card p-6 md:p-8 space-y-5">
      {items.map((it) => (
        <div key={it.key} className="grid grid-cols-12 items-center gap-4">
          <span className="col-span-12 sm:col-span-5 text-rd-ink text-sm">{it.label}</span>
          <div className="col-span-10 sm:col-span-6">
            <SegmentScale value={it.value} fillClassName={fillFor(it.value)} />
          </div>
          <span className="col-span-2 sm:col-span-1 text-rd-ink tabular-nums text-right font-semibold text-sm">
            {it.value}<span className="text-rd-muted">/5</span>
          </span>
        </div>
      ))}
    </div>
  );
}
