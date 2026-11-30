// Крупная цифра (бюджет, индекс) — Prata 44–48px моб. / 56–64px десктоп,
// см. ТЗ «Шкала размеров». Используется и отдельно, и внутри карточек.
export function StatCard({
  value,
  suffix,
  label,
  sublabel,
  tone = "light",
  blurred = false,
}: {
  value: React.ReactNode;
  suffix?: string;
  label?: string;
  sublabel?: string;
  tone?: "light" | "dark";
  /** Размывает цифру (`filter: blur`) — см. LockedRow для пейволла. */
  blurred?: boolean;
}) {
  const valueClass = tone === "dark" ? "text-rd-dark-heading" : "text-rd-ink";
  const labelClass = tone === "dark" ? "text-rd-dark-caption" : "text-rd-muted";
  return (
    <div>
      {label && (
        <p
          className={`text-[14px] font-golos font-semibold uppercase tracking-[0.14em] mb-2 ${labelClass}`}
        >
          {label}
        </p>
      )}
      <div
        className={`font-prata leading-none tabular-nums text-[44px] md:text-[64px] ${valueClass}`}
        style={blurred ? { filter: "blur(8px)" } : undefined}
        aria-hidden={blurred}
      >
        {value}
        {suffix && (
          <span className="text-[0.45em] font-golos font-medium align-baseline ml-1">
            {suffix}
          </span>
        )}
      </div>
      {sublabel && (
        <p className={`mt-2 text-sm ${labelClass}`}>{sublabel}</p>
      )}
    </div>
  );
}
