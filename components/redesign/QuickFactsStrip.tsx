import type { City } from "@/lib/types";
import { getVisa } from "@/lib/visa";
import { currencyLabel } from "@/lib/currency";

// Полоса фактов: 6 штук (индекс цен, климат, язык, валюта, виза, население) —
// 2×3 на телефоне, 6 в ряд на десктопе, значения — Prata (ТЗ, раздел
// «Структура страницы»).
export function QuickFactsStrip({ city, costIndex }: { city: City; costIndex?: number | null }) {
  const visa = getVisa(city);
  const facts = [
    { label: "Индекс цен", value: costIndex != null ? `${costIndex}` : null, hint: costIndex != null ? "Москва = 100" : undefined },
    { label: "Климат", value: city.climate },
    { label: "Язык", value: city.language },
    { label: "Валюта", value: city.currency ? currencyLabel(city.currency) : null },
    { label: "Виза", value: visa.label },
    { label: "Население", value: city.population },
  ].filter((f) => f.value);

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
      {facts.map((f) => (
        <div key={f.label} className="rounded-2xl border border-rd-line bg-rd-card p-4">
          <p className="text-rd-muted text-[14px] uppercase tracking-[0.12em] mb-2">{f.label}</p>
          <p className="font-prata text-xl text-rd-ink leading-tight">{f.value}</p>
          {f.hint && <p className="text-rd-muted text-sm mt-1">{f.hint}</p>}
        </div>
      ))}
    </div>
  );
}
