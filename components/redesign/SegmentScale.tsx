// Шкала из 5 сегментов (сложность переезда, безопасность и среда) — пустые
// сегменты всегда видны как --rd-track, не display:none (критерий приёмки).
export function SegmentScale({
  value,
  max = 5,
  fillClassName = "bg-rd-copper",
}: {
  /** 1..max — сколько сегментов заполнено. */
  value: number;
  max?: number;
  fillClassName?: string;
}) {
  return (
    <div className="flex items-center gap-1.5" role="img" aria-label={`${value} из ${max}`}>
      {Array.from({ length: max }, (_, i) => i + 1).map((n) => (
        <div
          key={n}
          className={`h-2 flex-1 rounded-full ${
            n <= value ? fillClassName : "bg-rd-track"
          }`}
          aria-hidden
        />
      ))}
    </div>
  );
}
