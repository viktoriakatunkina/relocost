import type { QualityData } from "@/lib/city-quality";
import { SegmentScale } from "./SegmentScale";

type Axis = { key: keyof QualityData; label: string };

const AXES: Axis[] = [
  { key: "safety", label: "Безопасность" },
  { key: "ecology", label: "Экология" },
  { key: "medicine", label: "Медицина" },
  { key: "climate_comfort", label: "Климат" },
];

const WORD: Record<1 | 2 | 3 | 4 | 5, string> = {
  1: "плохо",
  2: "ниже среднего",
  3: "средне",
  4: "хорошо",
  5: "отлично",
};

const FILL: Record<1 | 2 | 3 | 4 | 5, string> = {
  1: "bg-rd-bad",
  2: "bg-rd-bad",
  3: "bg-rd-copper",
  4: "bg-rd-good",
  5: "bg-rd-good",
};

// Секция 12 «Безопасность и среда»: 4 карточки со шкалой из 5 сегментов.
export function QualityScales({ data }: { data: QualityData }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      {AXES.map(({ key, label }) => {
        const score = data[key] as 1 | 2 | 3 | 4 | 5;
        return (
          <div key={key} className="rounded-2xl border border-rd-line bg-rd-card p-5 flex flex-col gap-3">
            <div className="flex items-baseline justify-between">
              <span className="text-rd-ink font-medium">{label}</span>
              <span className="text-rd-ink-soft text-sm">{WORD[score]}</span>
            </div>
            <SegmentScale value={score} fillClassName={FILL[score]} />
          </div>
        );
      })}
    </div>
  );
}
