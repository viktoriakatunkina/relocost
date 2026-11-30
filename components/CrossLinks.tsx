import { Link } from "@/i18n/navigation";

// Блок перекрестных ссылок «Смотрите также» — плотная перелинковка между типами
// страниц (город ↔ страна ↔ сравнение ↔ рейтинг), как у Numbeo: помогает обходу
// поисковика и распределяет ссылочный вес по сайту. Чистый презентационный
// компонент: ссылки строит вызывающая страница из уже доступных данных (без
// новых запросов). Дубли по href отсекаются (напр. оба города одной страны).
export function CrossLinks({
  title = "Смотрите также",
  links,
}: {
  title?: string;
  links: { href: string; label: string }[];
}) {
  const seen = new Set<string>();
  const items = links.filter((l) => {
    if (!l.href || !l.label || seen.has(l.href)) return false;
    seen.add(l.href);
    return true;
  });
  if (items.length === 0) return null;

  return (
    <section className="max-w-6xl mx-auto px-6 pt-10 md:pt-16">
      <h2 className="font-serif text-2xl md:text-3xl text-cream mb-6">{title}</h2>
      {/* 2026-11-18 (аудит вёрстки, п.23): на /compare у этого блока бывает
          ~89 пунктов ("🇬🇪 Тбилиси или 🇦🇲 Ереван" и т.п.) — с чистым
          flex-wrap длинные подписи (особенно пары стран) не влезали по
          двое в строку мобильного экрана, и список визуально вставал по
          одному чипу на строку, кратно раздувая длину страницы. Сетка в 2
          колонки на мобиле гарантирует минимум 2 в ряд (текст переносится
          внутри чипа, а не выталкивает его на новую строку); от sm: — как
          раньше, свободный flex-wrap. */}
      <div className="grid grid-cols-2 gap-2.5 sm:flex sm:flex-wrap sm:gap-3">
        {items.map((l) => (
          <Link
            key={l.href + l.label}
            href={l.href}
            className="px-4 py-2.5 rounded-pill bg-surface border hairline text-brandy/90 hover:text-copper hover:border-copper/40 transition text-sm text-center sm:text-left"
          >
            {l.label}
          </Link>
        ))}
      </div>
    </section>
  );
}
