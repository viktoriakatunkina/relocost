// Строка E-E-A-T: дата обновления данных + источник.
// R-21 (SEO-аудит 2026-11-30): дата берется из max(updated_at) по строкам цен
// города/страны (см. latestUpdateISO). DATA_UPDATED_DATE — только ФОЛБЭК на
// случай, когда updated_at недоступен (нет строк цен или поле не пришло из БД).
export const DATA_UPDATED_DATE = "29.06.2026";
export const DATA_SOURCE = "Numbeo";

// GEO/AEO-аудит 2026-11-16: та же дата, что видна пользователю в бейдже
// ("Обновлено 29.06.2026"), нужна и в JSON-LD (dateModified) — чтобы текст и
// структурированные данные не расходились. DD.MM.YYYY → ISO 8601.
export function dataUpdatedISO(updatedAt?: string | null): string {
  if (updatedAt) return updatedAt;
  const [day, month, year] = DATA_UPDATED_DATE.split(".");
  return `${year}-${month}-${day}`;
}

function isoToDisplay(iso: string): string {
  const [year, month, day] = iso.split("-");
  return `${day}.${month}.${year}`;
}

export function DataSourceBadge({
  updatedLabel,
  sourceLabel,
  updatedAt,
}: {
  updatedLabel: string; // «Обновлено» / «Updated»
  sourceLabel: string;  // «Источник» / «Source»
  /** YYYY-MM-DD из latestUpdateISO(); без него показывается фолбэк-дата. */
  updatedAt?: string | null;
}) {
  const shown = updatedAt ? isoToDisplay(updatedAt) : DATA_UPDATED_DATE;
  return (
    <p className="text-muted text-xs flex items-center gap-1.5 mt-2">
      <svg
        width="12"
        height="12"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden
        className="shrink-0 opacity-70"
      >
        <circle cx="12" cy="12" r="10" />
        <polyline points="12 6 12 12 16 14" />
      </svg>
      <span>
        {updatedLabel} {shown} · {sourceLabel}: {DATA_SOURCE}
      </span>
    </p>
  );
}
