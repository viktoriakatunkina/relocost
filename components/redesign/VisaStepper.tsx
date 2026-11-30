import type { CityContent } from "@/lib/cities-content";
import { typo } from "@/lib/typography";

// Секция 20 «Виза и легализация»: вертикальный степпер 01–05 с линией между
// шагами, колонка ≤ 860px.
export function VisaStepper({ steps }: { steps: CityContent["visa_steps"] }) {
  return (
    <ol className="relative max-w-[860px]">
      {steps.map((s, i) => (
        <li key={i} className="relative pl-16 pb-10 last:pb-0">
          {i < steps.length - 1 && (
            <span
              aria-hidden
              className="absolute left-[22px] top-11 bottom-0 w-px bg-rd-line"
            />
          )}
          <span className="absolute left-0 top-0 font-prata text-3xl text-rd-copper-dark leading-none w-11 h-11 flex items-center justify-center rounded-full bg-rd-clay/60">
            {String(i + 1).padStart(2, "0")}
          </span>
          <div className="rounded-2xl bg-rd-card border border-rd-line p-5 md:p-6">
            <h3 className="font-prata text-xl md:text-2xl text-rd-ink mb-2 [text-wrap:pretty]">
              {typo(s.title)}
            </h3>
            <p className="text-rd-ink-soft leading-relaxed [text-wrap:pretty]">
              {typo(s.description)}
            </p>
          </div>
        </li>
      ))}
    </ol>
  );
}
