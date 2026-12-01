import type { CompareFaqItem } from "@/lib/compare";
import { typo } from "@/lib/typography";

// Текст-вывод + FAQ для compare-страницы. Контент генерируется из чисел
// сравнения (lib/compare.ts), здесь — только отрисовка + FAQPage JSON-LD.
//
// R-23 (SEO-аудит 2026-11-30): раньше FAQ был аккордеоном на useState и в DOM
// попадал ответ только на открытый вопрос, а в JSON-LD уходили все — разметка
// не совпадала с видимым текстом. Теперь каждый вопрос — нативный <details>:
// ответы всех вопросов всегда есть в HTML (свернутые скрыты браузером, но
// читаются), JSON-LD строится из того же списка faq, что и разметка.
export function CompareDetails({
  summary,
  faq,
  title = "Что выбрать",
  faqTitle = "Частые вопросы",
}: {
  summary: string[];
  faq: CompareFaqItem[];
  title?: string;
  faqTitle?: string;
}) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faq.map((f) => ({
      "@type": "Question",
      name: f.question,
      acceptedAnswer: { "@type": "Answer", text: f.answer },
    })),
  };

  return (
    <>
      {summary.length > 0 && (
        <section className="max-w-4xl mx-auto px-6 pt-14 md:pt-20">
          <span className="eyebrow">Вывод</span>
          <h2 className="font-serif text-3xl md:text-5xl text-cream mt-6 mb-8">
            {title}
          </h2>
          <div className="space-y-4">
            {summary.map((p, i) => (
              <p
                key={i}
                className="text-brandy/90 text-lg leading-relaxed text-pretty"
              >
                {typo(p)}
              </p>
            ))}
          </div>
        </section>
      )}

      {faq.length > 0 && (
        <section className="max-w-4xl mx-auto px-6 pt-14 md:pt-20">
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
          />
          <span className="eyebrow">FAQ</span>
          <h2 className="font-serif text-3xl md:text-5xl text-cream mt-6 mb-10">
            {faqTitle}
          </h2>
          <div className="space-y-3">
            {faq.map((item, i) => (
              <details
                key={i}
                open={i === 0}
                className="group rounded-3xl bg-surface border hairline overflow-hidden open:border-copper/30 open:bg-surface-elevated transition"
              >
                <summary className="cursor-pointer flex items-center justify-between gap-4 px-6 py-5 list-none [&::-webkit-details-marker]:hidden">
                  <span className="text-cream font-medium text-base md:text-lg text-pretty">
                    {typo(item.question)}
                  </span>
                  <span
                    className="text-copper text-2xl leading-none transition-transform group-open:rotate-45 shrink-0"
                    aria-hidden
                  >
                    +
                  </span>
                </summary>
                <div className="px-6 pb-6 text-brandy/90 leading-relaxed text-pretty">
                  {typo(item.answer)}
                </div>
              </details>
            ))}
          </div>
        </section>
      )}
    </>
  );
}
