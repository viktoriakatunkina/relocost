import Image from "next/image";
import { Prose, type ProseParagraph } from "./Prose";
import { PullQuote } from "./PullQuote";

// Секция 05 «Жизнь в городе» — главный пример «воздуха в тексте» из ТЗ:
// буквица в первом абзаце → фото → абзац разбит на два → выноска (дублирует
// фразу из текста, не вырезая её) → абзац 3. Десктоп: текст в колонке
// 680px, фото+выноска — в липкой колонке справа. Телефон: фото и выноска
// идут МЕЖДУ абзацами в естественном потоке (две копии фото/выноски,
// mobile/desktop — переключаются через display, без JS; текст абзацев не
// дублируется, только фото (без SEO-веса) и уже дублируемая по ТЗ цитата).
export function JournalSection({
  paragraphs,
  quote,
  photoSrc,
  photoAlt,
}: {
  /** [p1(буквица), p2a, p2b, p3] */
  paragraphs: [ProseParagraph, ProseParagraph, ProseParagraph, ProseParagraph];
  quote: string;
  photoSrc: string | null;
  photoAlt: string;
}) {
  const [p1, p2a, p2b, p3] = paragraphs;

  // JSX-переменная (не компонент-функция, объявленная в render) — фото
  // показывается дважды (мобильная позиция в потоке + десктопная липкая
  // колонка), переключение через md:hidden/hidden md:flex, без JS.
  const photo = photoSrc ? (
    <div className="relative w-full aspect-[4/3] rounded-[24px] overflow-hidden border border-rd-line">
      <Image src={photoSrc} alt={photoAlt} fill sizes="(max-width: 768px) 100vw, 420px" className="object-cover" />
    </div>
  ) : null;

  return (
    <div className="md:grid md:grid-cols-[680px_minmax(0,1fr)] md:gap-12 md:items-start">
      <div>
        <Prose paragraphs={[p1]} />
        <div className="md:hidden my-6">{photo}</div>
        <Prose paragraphs={[p2a]} />
        <div className="md:hidden my-6">
          <PullQuote>{quote}</PullQuote>
        </div>
        <Prose paragraphs={[p2b, p3]} />
      </div>

      <div className="hidden md:flex md:flex-col gap-6 md:sticky md:top-32">
        {photo}
        <PullQuote>{quote}</PullQuote>
      </div>
    </div>
  );
}
