// Горизонтальный прогресс-бар с ВСЕГДА видимой дорожкой (--rd-track) —
// см. критерий приёмки «У всех прогресс-баров и шкал видна дорожка».
export function ProgressBar({
  pct,
  fillClassName = "bg-rd-copper",
  height = "h-2.5",
  animated = true,
}: {
  /** 0..100 */
  pct: number;
  fillClassName?: string;
  height?: string;
  animated?: boolean;
}) {
  const clamped = Math.max(0, Math.min(100, pct));
  return (
    <div className={`w-full ${height} rounded-full bg-rd-track overflow-hidden`}>
      <div
        className={`h-full rounded-full ${fillClassName} ${
          animated ? "transition-[width] duration-[900ms] ease-out" : ""
        }`}
        style={{ width: `${clamped}%` }}
        aria-hidden
      />
    </div>
  );
}

// Дивергентный бар от центральной оси (0 посередине) — для «Тбилиси против
// Москвы»: дешевле — влево (good), дороже — вправо (bad).
export function DivergentBar({
  pct,
  cheaper,
}: {
  /** 0..100 — доля заполнения от центра в выбранную сторону. */
  pct: number;
  cheaper: boolean;
}) {
  const clamped = Math.max(0, Math.min(100, pct));
  return (
    <div className="relative h-3 rounded-full bg-rd-track overflow-hidden">
      <div
        className="absolute top-[-3px] bottom-[-3px] left-1/2 w-px bg-rd-ink/20"
        aria-hidden
      />
      <div
        className={`absolute top-0 h-full transition-[width] duration-[900ms] ease-out ${
          cheaper
            ? "right-1/2 rounded-l-full bg-rd-good"
            : "left-1/2 rounded-r-full bg-rd-bad"
        }`}
        style={{ width: `${clamped / 2}%` }}
        aria-hidden
      />
    </div>
  );
}
