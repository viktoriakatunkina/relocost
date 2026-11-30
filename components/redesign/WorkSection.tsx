import type { CityContent } from "@/lib/cities-content";
import { typo } from "@/lib/typography";

// Секция 17 «Работа в городе»: текст + теги слева, ниже 3 карточки
// (зарплаты, удалёнка, интернет). Фото — в асимметричной сетке со
// стороны страницы (см. page.tsx), здесь — только текстовый блок.
export function WorkSection({ work }: { work: NonNullable<CityContent["work"]> }) {
  return (
    <div>
      <p className="text-rd-ink-soft text-lg leading-relaxed mb-5 max-w-[68ch] [text-wrap:pretty]">
        {typo(work.summary)}
      </p>
      <div className="flex flex-wrap gap-2 mb-8">
        {work.sectors.map((s) => (
          <span key={s} className="px-3.5 py-1.5 rounded-[100px] border border-rd-line bg-rd-card text-rd-ink-soft text-sm">
            {s}
          </span>
        ))}
      </div>
      <div className="grid sm:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-rd-line bg-rd-card p-5">
          <p className="text-rd-copper-dark text-sm uppercase tracking-[0.12em] font-semibold mb-2">Зарплаты</p>
          <p className="text-rd-ink text-sm leading-relaxed [text-wrap:pretty]">{typo(work.salary)}</p>
        </div>
        <div className="rounded-2xl border border-rd-line bg-rd-card p-5">
          <p className="text-rd-copper-dark text-sm uppercase tracking-[0.12em] font-semibold mb-2">Удалёнка</p>
          <p className="text-rd-ink text-sm leading-relaxed [text-wrap:pretty]">{typo(work.remote)}</p>
        </div>
        <div className="rounded-2xl border border-rd-line bg-rd-card p-5">
          <p className="text-rd-copper-dark text-sm uppercase tracking-[0.12em] font-semibold mb-2">Интернет</p>
          <p className="text-rd-ink text-sm leading-relaxed [text-wrap:pretty]">{typo(work.internet)}</p>
        </div>
      </div>
    </div>
  );
}
