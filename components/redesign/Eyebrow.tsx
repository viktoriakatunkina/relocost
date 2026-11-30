// Надзаголовок раздела: «05 — О городе». Номер — Prata 22px, подпись —
// Golos 15px/600. На тёмных секциях (pine) цвет темнее/светлее переключается
// через tone, чтобы не терять контраст 4.5:1.
export function Eyebrow({
  number,
  children,
  tone = "light",
}: {
  /** "01".."25" — печатается перед "—". Без номера — просто подпись. */
  number?: string;
  children: React.ReactNode;
  tone?: "light" | "dark";
}) {
  const labelClass =
    tone === "dark" ? "text-rd-dark-caption" : "text-rd-copper-dark";
  const numberClass = tone === "dark" ? "text-rd-dark-heading" : "text-rd-ink";
  return (
    <p className="flex items-baseline gap-3 mb-4">
      {number && (
        <span className={`font-prata text-[22px] leading-none ${numberClass}`}>
          {number}
        </span>
      )}
      <span
        className={`font-golos text-[15px] font-semibold uppercase tracking-[0.12em] ${labelClass}`}
      >
        {number ? "— " : ""}
        {children}
      </span>
    </p>
  );
}
