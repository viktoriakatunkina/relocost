import type { CityVerdictBlock } from "@/lib/city-verdict-block";

// Секция 02 «Коротко о городе»: плюсы/минусы в цветных карточках (good/bad
// фон), «Для кого подходит» чипами, вывод — цитатой на тёмном фоне (отдельно,
// см. page.tsx — цитата рендерится в тёмной секции сразу под этим блоком).
export function VerdictBlock({
  block,
  prosTitle,
  consTitle,
  audienceTitle,
}: {
  block: CityVerdictBlock;
  prosTitle: string;
  consTitle: string;
  audienceTitle: string;
}) {
  if (!block.hasEnoughData) return null;
  return (
    <div>
      <div className="grid md:grid-cols-2 gap-5 mb-6">
        <div className="rounded-[22px] bg-rd-good-bg border border-rd-good/25 p-6 md:p-8">
          <div className="flex items-center gap-3 mb-5">
            <span className="w-9 h-9 rounded-full flex items-center justify-center text-lg font-semibold shrink-0 bg-rd-good/20 text-rd-good">+</span>
            <h3 className="font-prata text-2xl text-rd-ink">{prosTitle}</h3>
          </div>
          <ul className="space-y-3">
            {block.pros.map((item) => (
              <li key={item.key} className="flex gap-3 text-rd-ink-soft leading-relaxed [text-wrap:pretty]">
                <span className="mt-2.5 w-1.5 h-1.5 rounded-full shrink-0 bg-rd-good" aria-hidden />
                <span>{item.label}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="rounded-[22px] bg-rd-bad-bg border border-rd-bad/25 p-6 md:p-8">
          <div className="flex items-center gap-3 mb-5">
            <span className="w-9 h-9 rounded-full flex items-center justify-center text-lg font-semibold shrink-0 bg-rd-bad/15 text-rd-bad">−</span>
            <h3 className="font-prata text-2xl text-rd-ink">{consTitle}</h3>
          </div>
          <ul className="space-y-3">
            {block.cons.map((item) => (
              <li key={item.key} className="flex gap-3 text-rd-ink-soft leading-relaxed [text-wrap:pretty]">
                <span className="mt-2.5 w-1.5 h-1.5 rounded-full shrink-0 bg-rd-bad" aria-hidden />
                <span>{item.label}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {block.audience.length > 0 && (
        <div className="p-6 md:p-8 rounded-[22px] bg-rd-card border border-rd-line">
          <p className="text-sm text-rd-muted mb-4 font-semibold uppercase tracking-[0.14em]">{audienceTitle}</p>
          <div className="flex flex-wrap gap-3">
            {block.audience.map((tag) => (
              <span
                key={tag.key}
                className="inline-flex items-center px-5 py-2.5 rounded-[100px] text-sm font-medium bg-rd-copper/10 border border-rd-copper/30 text-rd-ink"
              >
                {tag.label}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
