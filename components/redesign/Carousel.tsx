// Горизонтальная карусель со scroll-padding-inline — первая/последняя
// карточка не прилипает к краю экрана (см. ТЗ «Технические требования»).
// Дети должны сами задавать себе ширину (shrink-0 w-[...]) — Carousel не
// навязывает min-w-0 детям напрямую, но контейнер — flex, так что при
// использовании grid-карточек внутри них нужен min-w-0 (ТЗ).
export function Carousel({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`flex gap-4 overflow-x-auto pb-2 snap-x snap-mandatory scrollbar-none -mx-5 px-5 sm:-mx-8 sm:px-8 xl:mx-0 xl:px-0 ${className}`}
      style={{ scrollPaddingInline: "20px" }}
    >
      {children}
    </div>
  );
}
