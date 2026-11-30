// Явный блок «чем мы отличаемся от Numbeo» — GEO/AEO-аудит 2026-11-16:
// уникальность Relocost (рубли по курсу ЦБ, визовые условия для россиян)
// была растворена в тексте по всей странице, ни ИИ-движки, ни читатель её
// не замечали как явное отличие. Выносим явной врезкой с понятным H2.
// Namecheck "Numbeo" уместен — это не реклама стороннего сервиса, а прямое
// сравнение, которое реально гуглят (см. app/[locale]/about/page.tsx и
// app/[locale]/rating/page.tsx, комментарий «УТП против Numbeo»).
import { typo } from "@/lib/typography";

type DiffItem = { title: string; text: string };

export function NumbeoDiff({
  cityIn,
  cityTo,
  visaLine,
}: {
  /** Предложный падеж с предлогом: «в Ереване» (lib/city-prepositional.ts). */
  cityIn: string;
  /** Винительный падеж с предлогом: «в Ереван» (lib/city-prepositional.ts). */
  cityTo: string;
  /** Персонализированная строка про визу — null, если город внутри России
   *  (виза не применима вовсе, этот пункт блока скрываем). */
  visaLine: string | null;
}) {
  const items: DiffItem[] = [
    {
      title: "Рубли по курсу ЦБ",
      text: `Все цены ${cityIn} на этой странице уже пересчитаны в рубли по официальному курсу ЦБ РФ — не нужно переводить доллары или местную валюту самостоятельно, как на Numbeo.`,
    },
    ...(visaLine
      ? [
          {
            title: "Визовые условия для россиян",
            text: visaLine,
          },
        ]
      : []),
    {
      title: "Индекс от Москвы, не Нью-Йорка",
      text: `Сравниваем стоимость жизни с Москвой (100) — не с Нью-Йорком, как Numbeo. Понятнее, если считаете бюджет в рублях и привыкли к российским ценам.`,
    },
  ];

  return (
    <section className="max-w-4xl mx-auto px-6 pt-14 md:pt-20">
      <span className="eyebrow">Чем мы отличаемся</span>
      <h2 className="font-serif text-3xl md:text-5xl text-cream mt-6 mb-3">
        Relocost vs Numbeo
      </h2>
      <p className="text-brandy/80 text-lg mb-10 max-w-2xl text-pretty">
        Numbeo — крупнейшая база пользовательских цен по городам мира, и мы
        тоже на неё опираемся как на один из источников. Но для россиянина,
        который планирует переезд {cityTo}, одних цен недостаточно — вот что
        Relocost считает и показывает дополнительно.
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {items.map((it, i) => (
          <div
            key={i}
            className="p-6 rounded-3xl bg-surface border hairline"
          >
            <div className="text-copper text-sm font-semibold mb-2">
              {String(i + 1).padStart(2, "0")}
            </div>
            <div className="text-cream font-medium mb-2">{it.title}</div>
            <p className="text-brandy/80 text-sm leading-relaxed text-pretty">
              {typo(it.text)}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
