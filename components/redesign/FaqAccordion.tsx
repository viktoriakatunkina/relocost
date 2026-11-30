import { typo } from "@/lib/typography";

export type FaqItem = { q: string; a: string };

// FAQ-аккордеон на <details>/<summary> — работает без JS (критично для SEO:
// ответы уже в HTML). Десктоп — 2 колонки (ТЗ, секция 24).
export function FaqAccordion({ items }: { items: FaqItem[] }) {
  if (items.length === 0) return null;
  return (
    <div className="grid md:grid-cols-2 gap-3 md:gap-4 [column-fill:_balance]">
      {items.map((it, i) => (
        <details
          key={i}
          className="group rounded-2xl border border-rd-line bg-rd-card px-5 py-4 [&_summary::-webkit-details-marker]:hidden"
        >
          <summary className="flex items-center justify-between gap-3 cursor-pointer list-none min-h-[44px] text-rd-ink font-medium [text-wrap:pretty]">
            <span>{typo(it.q)}</span>
            <span
              aria-hidden
              className="shrink-0 w-6 h-6 flex items-center justify-center rounded-full border border-rd-line text-rd-copper-dark transition-transform group-open:rotate-45"
            >
              +
            </span>
          </summary>
          <p className="mt-3 text-rd-ink-soft text-[15px] leading-relaxed [text-wrap:pretty]">
            {typo(it.a)}
          </p>
        </details>
      ))}
    </div>
  );
}
