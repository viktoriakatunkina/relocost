// Секция 21 «Партнёры»: 3 карточки с пометкой «Реклама». Те же ссылки и
// маркеры, что в боевом CityPartners.tsx (переменные окружения не меняем).
const TP_MARKER = process.env.NEXT_PUBLIC_TP_MARKER ?? "";
const CHEREHAPA_ID = process.env.NEXT_PUBLIC_CHEREHAPA_ID ?? "";

const PARTNERS = [
  { id: "aviasales", heading: "Авиабилеты", subheading: "Поиск дешёвых рейсов", cta: "Найти билет", href: `https://www.aviasales.ru/?marker=${TP_MARKER}` },
  { id: "hotellook", heading: "Жильё на первое время", subheading: "Отели и апартаменты для старта", cta: "Найти жильё", href: `https://hotellook.ru/?marker=${TP_MARKER}` },
  { id: "cherehapa", heading: "Страховка", subheading: "Медицинская страховка для экспата", cta: "Оформить", href: `https://cherehapa.ru/?partnerId=${CHEREHAPA_ID}` },
] as const;

export function PartnerCards() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      {PARTNERS.map((p) => (
        <a
          key={p.id}
          href={p.href}
          target="_blank"
          rel="noopener noreferrer sponsored"
          className="relative flex flex-col gap-4 p-6 rounded-[22px] border border-rd-line bg-rd-card hover:border-rd-copper-dark/40 hover:-translate-y-1 transition-all"
        >
          <span className="absolute top-3 right-3 text-[14px] text-rd-muted uppercase tracking-widest">Реклама</span>
          <div className="flex flex-col gap-1">
            <p className="text-rd-ink font-semibold text-lg">{p.heading}</p>
            <p className="text-rd-ink-soft text-sm">{p.subheading}</p>
          </div>
          <span className="inline-flex items-center gap-1.5 mt-auto self-start px-4 py-2 rounded-[100px] bg-rd-copper text-rd-ink text-sm font-semibold">
            {p.cta}
          </span>
        </a>
      ))}
    </div>
  );
}
