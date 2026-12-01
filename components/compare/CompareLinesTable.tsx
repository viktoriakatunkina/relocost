import { formatRub } from "@/lib/cities";

// Общая семантическая таблица «Категория | A | B | Разница %» для сравнения
// двух городов и двух стран (R-30, SEO-аудит 2026-11-30). Использует только
// УЖЕ вычисленные и уже открытые значения строк сравнения — ничего платного
// не раскрывает, новых данных не добавляет.

export type CompareTableLine = {
  key: string;
  label: string;
  a: number;
  b: number;
  unit: "rub" | "score";
  winner: "a" | "b" | "tie";
};

export function CompareLinesTable({
  aName,
  bName,
  lines,
  caption,
  updatedDate,
  emphasizeKey,
}: {
  aName: string;
  bName: string;
  lines: CompareTableLine[];
  /** Что именно сравниваем (для caption), без даты. */
  caption: string;
  /** «DD.MM.YYYY» — та же дата, что в бейдже источника данных. */
  updatedDate?: string;
  /** Строка-итог, которую выделяем фоном (например, «monthly»). */
  emphasizeKey?: string;
}) {
  // Нулевое значение — «нет данных», а не «0 ₽»: строку, где нет данных ни у
  // одной стороны, не показываем вовсе (R-23).
  const rows = lines.filter((l) => l.a > 0 || l.b > 0);

  const fmt = (l: CompareTableLine, n: number) =>
    n <= 0 ? "нет данных" : l.unit === "rub" ? formatRub(n) : `${n}/5`;

  // «Разница, %»: насколько большее значение больше меньшего. Считается из
  // тех же чисел, что показаны в строке. Для tie и неполных строк — прочерк.
  const diff = (l: CompareTableLine): string => {
    if (l.winner === "tie" || l.a <= 0 || l.b <= 0) return "—";
    const pct = Math.round((Math.max(l.a, l.b) / Math.min(l.a, l.b) - 1) * 100);
    if (pct < 1) return "—";
    const higher = l.a > l.b ? aName : bName;
    return `${higher}: +${pct}%`;
  };

  return (
    <div className="overflow-x-auto rounded-2xl bg-surface border hairline">
      <table className="w-full min-w-[440px] text-left border-collapse">
        <caption className="sr-only">
          {caption}
          {updatedDate ? `. Данные на ${updatedDate}` : ""}. Суммы в рублях в месяц, сложность — по шкале от 1 до 5
        </caption>
        <thead>
          <tr className="text-brandy/60 text-xs uppercase tracking-wider border-b hairline">
            <th scope="col" className="px-5 py-3 font-medium">Категория</th>
            <th scope="col" className="px-3 py-3 font-medium text-right">{aName}</th>
            <th scope="col" className="px-3 py-3 font-medium text-right">{bName}</th>
            <th scope="col" className="px-5 py-3 font-medium text-right whitespace-nowrap">Разница, %</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((l) => {
            const aWin = l.winner === "a" && l.a > 0 && l.b > 0;
            const bWin = l.winner === "b" && l.a > 0 && l.b > 0;
            return (
              <tr
                key={l.key}
                className={`border-b border-dingley/20 last:border-0 ${
                  l.key === emphasizeKey ? "bg-surface-elevated/60" : ""
                }`}
              >
                <th
                  scope="row"
                  className={`px-5 py-4 text-sm md:text-base ${
                    l.key === emphasizeKey ? "text-cream font-medium" : "text-brandy/90 font-normal"
                  }`}
                >
                  {l.label}
                </th>
                <td
                  className={`px-3 py-4 text-right tabular-nums whitespace-nowrap ${
                    aWin ? "text-copper font-semibold" : l.a > 0 ? "text-cream" : "text-brandy/50 text-sm"
                  }`}
                >
                  {fmt(l, l.a)}
                  {aWin && (
                    <span className="hidden md:inline ml-2 text-xs uppercase text-copper/80">лучше</span>
                  )}
                </td>
                <td
                  className={`px-3 py-4 text-right tabular-nums whitespace-nowrap ${
                    bWin ? "text-copper font-semibold" : l.b > 0 ? "text-cream" : "text-brandy/50 text-sm"
                  }`}
                >
                  {fmt(l, l.b)}
                  {bWin && (
                    <span className="hidden md:inline ml-2 text-xs uppercase text-copper/80">лучше</span>
                  )}
                </td>
                <td className="px-5 py-4 text-right tabular-nums text-brandy/70 text-sm whitespace-nowrap">
                  {diff(l)}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
