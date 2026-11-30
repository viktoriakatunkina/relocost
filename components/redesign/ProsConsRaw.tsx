import { typo } from "@/lib/typography";

// Секция 22 «Плюсы и минусы» — ТЗ: «как в 02», то есть тот же визуальный
// язык карточек (см. VerdictBlock.tsx), но ДРУГОЙ источник текста: здесь —
// буквальные строки CITY_CONTENT.pros/cons (lib/cities-content.ts), а не
// шаблонные фразы buildCityVerdictBlock из секции 02. Нужно отдельной
// секцией, а не дублем 02, иначе эти буквальные предложения вообще не
// попадают в HTML редизайна (на боевой странице их показывает отдельный
// компонент ProsCons.tsx, не CityVerdict.tsx) — потерялась бы часть текста
// боевой страницы.
export function ProsConsRaw({ pros, cons }: { pros: string[]; cons: string[] }) {
  return (
    <div className="grid md:grid-cols-2 gap-5">
      <div className="rounded-[22px] bg-rd-good-bg border border-rd-good/25 p-6 md:p-8">
        <div className="flex items-center gap-3 mb-5">
          <span className="w-9 h-9 rounded-full flex items-center justify-center text-lg font-semibold shrink-0 bg-rd-good/20 text-rd-good">+</span>
          <h3 className="font-prata text-2xl text-rd-ink">Сильные стороны</h3>
        </div>
        <ul className="space-y-3">
          {pros.map((it, i) => (
            <li key={i} className="flex gap-3 text-rd-ink-soft leading-relaxed [text-wrap:pretty]">
              <span className="mt-2.5 w-1.5 h-1.5 rounded-full shrink-0 bg-rd-good" aria-hidden />
              <span>{typo(it)}</span>
            </li>
          ))}
        </ul>
      </div>
      <div className="rounded-[22px] bg-rd-bad-bg border border-rd-bad/25 p-6 md:p-8">
        <div className="flex items-center gap-3 mb-5">
          <span className="w-9 h-9 rounded-full flex items-center justify-center text-lg font-semibold shrink-0 bg-rd-bad/15 text-rd-bad">−</span>
          <h3 className="font-prata text-2xl text-rd-ink">Что учитывать</h3>
        </div>
        <ul className="space-y-3">
          {cons.map((it, i) => (
            <li key={i} className="flex gap-3 text-rd-ink-soft leading-relaxed [text-wrap:pretty]">
              <span className="mt-2.5 w-1.5 h-1.5 rounded-full shrink-0 bg-rd-bad" aria-hidden />
              <span>{typo(it)}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
