import type { CompareLine } from "@/lib/compare";
import type { City } from "@/lib/types";
import { CompareLinesTable } from "@/components/compare/CompareLinesTable";

// R-30: сравнение двух городов — семантическая <table> (caption, thead,
// th scope, колонка «Разница, %») вместо сетки div. Логика строк прежняя.
export function CompareTable({
  a,
  b,
  lines,
  updatedDate,
}: {
  a: City;
  b: City;
  lines: CompareLine[];
  updatedDate?: string;
}) {
  return (
    <section className="max-w-6xl mx-auto px-6 pt-10 md:pt-16">
      <h2 className="font-serif text-3xl md:text-4xl text-cream mb-8">
        Победитель по категориям
      </h2>
      <CompareLinesTable
        aName={a.name_ru}
        bName={b.name_ru}
        lines={lines}
        caption={`Сравнение стоимости жизни: ${a.name_ru} и ${b.name_ru}`}
        updatedDate={updatedDate}
      />
    </section>
  );
}
