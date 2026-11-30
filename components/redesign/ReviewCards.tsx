import type { CityContent } from "@/lib/cities-content";
import { typo } from "@/lib/typography";
import { movedVerbRu } from "@/lib/gender";
import { ShareButton } from "@/components/ShareButton";

// Секция 23 «Опыт переехавших»: карточки-цитаты в 2 колонки + «Поделиться».
// Дисклеймер про иллюстративность — обязателен (см. CLAUDE.md, "Контентная
// честность"), не убираем и не ослабляем формулировку боевой страницы.
export function ReviewCards({
  reviews,
  cityName,
}: {
  reviews: CityContent["reviews"];
  cityName: string;
}) {
  if (!reviews.length) return null;
  const shareText = `Типичный опыт переезда в ${cityName} — считаю бюджет на Relocost`;

  return (
    <div>
      <p className="text-rd-muted text-sm mb-6">
        Иллюстративные примеры по частым сценариям переезда — не отзывы конкретных людей.
      </p>
      <div className="grid md:grid-cols-2 gap-4">
        {reviews.map((r, i) => (
          <article key={i} className="relative p-5 md:p-7 rounded-[22px] border border-rd-line bg-rd-card">
            <span className="absolute -top-2 left-5 text-5xl font-prata text-rd-copper/30 leading-none select-none" aria-hidden>
              &ldquo;
            </span>
            <blockquote className="text-rd-ink leading-relaxed mb-4 text-[15px] md:text-base [text-wrap:pretty]">
              {typo(r.text)}
            </blockquote>
            <footer className="text-sm text-rd-muted flex items-center gap-2 flex-wrap">
              <span className="text-rd-ink font-semibold">Типичный случай</span>
              {r.profession && <span>· {r.profession}</span>}
              {r.age && <span>· {r.age} лет</span>}
              {r.moved_year && <span>· {movedVerbRu(r.author)} в {r.moved_year}</span>}
            </footer>
          </article>
        ))}
      </div>
      <div className="mt-6 flex justify-center">
        {/* См. комментарий в MoneySlider.tsx: тёмная подложка под боевой
            ShareButton, чтобы его светлый текст был читаем на светлом фоне. */}
        <div className="inline-flex rounded-[100px] bg-rd-ink p-1">
          <ShareButton title={shareText} text={shareText} variant="ghost" />
        </div>
      </div>
    </div>
  );
}
