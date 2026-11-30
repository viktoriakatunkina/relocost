import type { LivingScoreResult, ScoreGrade } from "@/lib/livingScore";
import { ProgressBar } from "./ProgressBar";

const GRADE_FILL: Record<ScoreGrade, string> = {
  A: "bg-rd-good",
  B: "bg-rd-good",
  C: "bg-rd-copper",
  D: "bg-rd-copper-dark",
  F: "bg-rd-bad",
};
const GRADE_STROKE: Record<ScoreGrade, string> = {
  A: "stroke-rd-good",
  B: "stroke-rd-good",
  C: "stroke-rd-copper",
  D: "stroke-rd-copper-dark",
  F: "stroke-rd-bad",
};
const GRADE_TEXT: Record<ScoreGrade, string> = {
  A: "text-rd-good",
  B: "text-rd-good",
  C: "text-rd-copper-dark",
  D: "text-rd-copper-dark",
  F: "text-rd-bad",
};

function CircleScore({ score, grade }: { score: number; grade: ScoreGrade }) {
  const r = 42;
  const circ = 2 * Math.PI * r;
  const dash = (score / 100) * circ;
  return (
    <div className="relative shrink-0 w-28 h-28">
      <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90" aria-hidden>
        <circle cx="50" cy="50" r={r} fill="none" stroke="currentColor" strokeWidth="8" className="text-rd-track" />
        <circle
          cx="50"
          cy="50"
          r={r}
          fill="none"
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={`${dash} ${circ}`}
          className={GRADE_STROKE[grade]}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className={`font-prata text-2xl leading-none tabular-nums ${GRADE_TEXT[grade]}`}>{score}</span>
        <span className="text-[14px] text-rd-muted mt-0.5">{grade}</span>
      </div>
    </div>
  );
}

export type LivingScoreT = {
  eyebrow: string;
  title: string;
  subtitle: string;
  totalLabel: string;
  availableCategories: string;
  noData: string;
  categories: Record<string, string>;
  grades: Record<string, string>;
};

// Секция 01 «Индекс качества жизни»: кольцо + 6 баров (2 колонки десктоп).
export function LivingScoreRing({
  result,
  t,
}: {
  result: LivingScoreResult;
  t: LivingScoreT;
}) {
  if (result.availableCount === 0) return null;
  const gradeLabel = t.grades[result.labelKey] ?? "";

  return (
    <div className="rounded-[22px] border border-rd-line bg-rd-card p-6 md:p-9">
      <div className="flex items-center gap-6 mb-8 pb-7 border-b border-rd-line">
        <CircleScore score={result.total} grade={result.grade} />
        <div>
          <div className="text-rd-ink font-semibold text-lg">
            {t.totalLabel}: {result.total}/100
          </div>
          <div className={`text-sm font-medium mt-0.5 ${GRADE_TEXT[result.grade]}`}>{gradeLabel}</div>
          <div className="text-rd-muted text-sm mt-2">
            {t.availableCategories.replace("{count}", String(result.availableCount))}
          </div>
        </div>
      </div>

      <ul className="grid sm:grid-cols-2 gap-x-8 gap-y-5">
        {result.categories.map((c) => (
          <li key={c.key} className="flex items-center gap-3">
            <div className="flex-1 min-w-0">
              <div className="flex items-baseline justify-between gap-2 mb-1.5">
                <span className="text-sm text-rd-ink-soft truncate">{t.categories[c.key] ?? c.key}</span>
                {c.available ? (
                  <span className={`text-sm font-bold tabular-nums shrink-0 ${GRADE_TEXT[c.grade]}`}>
                    {c.grade} · {c.score}
                  </span>
                ) : (
                  <span className="text-sm text-rd-muted shrink-0">{t.noData}</span>
                )}
              </div>
              {c.available ? (
                <ProgressBar pct={c.score} fillClassName={GRADE_FILL[c.grade]} height="h-1.5" />
              ) : (
                <ProgressBar pct={0} animated={false} height="h-1.5" />
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
