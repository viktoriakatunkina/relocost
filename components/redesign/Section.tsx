import { Container } from "./Container";

export type SectionBg = "sand" | "paper" | "pine" | "clay";

const BG_CLASS: Record<SectionBg, string> = {
  sand: "bg-rd-sand text-rd-ink",
  paper: "bg-rd-paper text-rd-ink",
  pine: "bg-rd-pine text-rd-dark-text",
  clay: "bg-rd-clay text-rd-ink",
};

// Обёртка секции: фон + вертикальные поля (56px моб. / 112px десктоп, см.
// ТЗ «Ширина и интервалы») + scroll-margin-top под липкие шапку/табы.
// id — для якорной навигации (TabsNav) и схлопывания с кнопкой "Наверх".
export function Section({
  id,
  bg = "sand",
  children,
  className = "",
  containerClassName = "",
  narrow = false,
}: {
  id?: string;
  bg?: SectionBg;
  children: React.ReactNode;
  className?: string;
  containerClassName?: string;
  narrow?: boolean;
}) {
  return (
    <section
      id={id}
      className={`scroll-mt-[128px] py-14 md:py-28 ${BG_CLASS[bg]} ${className}`}
    >
      <Container narrow={narrow} className={containerClassName}>
        {children}
      </Container>
    </section>
  );
}
