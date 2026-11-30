// Общий горизонтальный контейнер журнальной раскладки.
// Десктоп: контейнер до 1200px, поля растут 20 → 32 → 120px (см. ТЗ,
// раздел «Брейкпоинты и проверка на ширинах»). На самых широких экранах
// (≥1280px) контейнер уже не растягивается — поля просто увеличиваются.
export function Container({
  children,
  className = "",
  narrow = false,
}: {
  children: React.ReactNode;
  className?: string;
  /** Узкая колонка для длинного текста (≤ 68ch) — см. Prose.tsx. */
  narrow?: boolean;
}) {
  return (
    <div
      className={`mx-auto w-full px-5 sm:px-8 xl:px-[clamp(2rem,calc((100vw-1200px)/2),7.5rem)] ${
        narrow ? "max-w-3xl" : "max-w-[1200px]"
      } ${className}`}
    >
      {children}
    </div>
  );
}
