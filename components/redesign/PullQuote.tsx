import { typo } from "@/lib/typography";

// Цитата-выноска с медной линией слева — дублирует фразу ИЗ текста рядом
// (не вырезает её оттуда), используется как «пауза» между абзацами в
// журнальной вёрстке (см. ТЗ «Правила ритма», п.2 и п.3).
export function PullQuote({
  children,
  tone = "light",
}: {
  children: string;
  tone?: "light" | "dark";
}) {
  const textClass = tone === "dark" ? "text-rd-dark-heading" : "text-rd-ink";
  return (
    <blockquote
      className={`border-l-[3px] border-rd-copper pl-5 md:pl-6 py-1 ${textClass}`}
    >
      <p className="font-prata text-[22px] md:text-[28px] leading-[1.3] [text-wrap:balance]">
        {typo(children)}
      </p>
    </blockquote>
  );
}
