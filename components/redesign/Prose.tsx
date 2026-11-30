import { typo } from "@/lib/typography";

export type ProseParagraph = {
  text: string;
  /** Лид-абзац (первый под H2): крупнее, цвет ink-soft. */
  lead?: boolean;
  /** Буквица на первой букве — только для самого первого абзаца раздела. */
  dropCap?: boolean;
  /**
   * Точные подстроки ИЗ text, которые нужно выделить полужирным (не больше
   * 2 на абзац, см. ТЗ «Правила ритма»). Подстроки не меняют и не вырезают
   * слова — просто оборачивают уже существующий текст в <strong>.
   */
  bold?: string[];
};

function renderWithBold(text: string, bold: string[] | undefined) {
  const marks = (bold ?? []).slice(0, 2).filter((m) => m && text.includes(m));
  if (marks.length === 0) return typo(text);

  // Разбиваем строку по найденным подстрокам, сохраняя исходный порядок и
  // символы — только оборачиваем совпадения в <strong>, ничего не удаляем.
  const re = new RegExp(
    marks.map((m) => m.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|"),
    "g",
  );
  const parts: Array<string | { bold: string }> = [];
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    if (m.index > last) parts.push(text.slice(last, m.index));
    parts.push({ bold: m[0] });
    last = m.index + m[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));

  return parts.map((p, i) =>
    typeof p === "string" ? (
      <span key={i}>{typo(p)}</span>
    ) : (
      <strong key={i} className="font-semibold">
        {typo(p.bold)}
      </strong>
    ),
  );
}

// Главный компонент «воздуха в тексте»: ширина колонки, межстрочный и
// межабзацный интервал, лид, буквица — всё по ТЗ «Ширина и интервалы».
// Колонка ограничена 68ch по умолчанию (desktop) через max-w на самом
// компоненте — родитель может сузить/расширить через className.
export function Prose({
  paragraphs,
  className = "",
}: {
  paragraphs: ProseParagraph[];
  className?: string;
}) {
  return (
    <div
      lang="ru"
      className={`max-w-[68ch] [&_p]:[text-wrap:pretty] md:[&_p]:[hyphens:none] [hyphens:auto] ${className}`}
    >
      {paragraphs.map((p, i) => {
        const base =
          "text-[17px] leading-[1.65] md:text-[19px] md:leading-[1.7] text-rd-ink";
        const lead = p.lead
          ? "text-[18px] leading-[1.6] md:text-[21px] md:leading-[1.6] text-rd-ink-soft"
          : base;
        const spacing = i === 0 ? "" : "mt-4 md:mt-[1.1em]";
        const dropCapClass = p.dropCap
          ? "first-letter:font-prata first-letter:text-[64px] md:first-letter:text-[80px] first-letter:leading-[0.8] first-letter:float-left first-letter:pr-2 first-letter:pt-1 first-letter:text-rd-copper-dark"
          : "";
        return (
          <p key={i} className={`${lead} ${spacing} ${dropCapClass}`}>
            {renderWithBold(p.text, p.bold)}
          </p>
        );
      })}
    </div>
  );
}
