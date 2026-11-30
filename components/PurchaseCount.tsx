// 2026-09-30 (аудит монетизации): "N человек купили за 30 дней" при
// небольших абсолютных числах читается как антиреклама ("почему так мало
// покупают?"), а не как соцдоказательство — особенно на этапе роста продаж.
// Раньше показывали только при count > 0 именно по этой причине ("0 покупок"
// не показывали никогда). Заменили на нейтральные trust-сигналы, которые не
// зависят от объёма продаж: не врут при любом количестве оплат. Название и
// сигнатура компонента (count) оставлены как есть — 6+ мест вызова по
// сайту (StickyBar, LockedSection, MonthlyBudget) не трогаем, значение
// count больше не используется.
// 2026-11-18 (аудит вёрстки, п.10): раньше разделители «·» были отдельными
// span-ами МЕЖДУ пунктами — при переносе строки такая точка оставалась
// висеть одна в конце первой строки (сам пункт с галочкой и текстом уже
// не отрывался, gap-1 внутри него это гарантировал, проблема была именно в
// разделителях). Теперь «·» — псевдоэлемент ::before у каждого пункта,
// кроме первого: он всегда переносится ВМЕСТЕ со своим пунктом на новую
// строку, никогда не остаётся одиноким в конце предыдущей.
import { useTranslations } from "next-intl";

const ITEM_CLASS =
  "inline-flex items-start gap-1 whitespace-nowrap [&:not(:first-child)]:before:content-['·'] [&:not(:first-child)]:before:mr-1.5 [&:not(:first-child)]:before:text-brandy/30";

export function PurchaseCount({ count }: { count: number }) {
  void count;
  const t = useTranslations("purchaseCount");
  return (
    <p className="mt-3 text-xs text-brandy/60 flex flex-wrap justify-center gap-x-3 gap-y-1">
      <span className={ITEM_CLASS}>
        <span aria-hidden>✓</span>{t("oneTime")}
      </span>
      <span className={ITEM_CLASS}>
        <span aria-hidden>✓</span>{t("forever")}
      </span>
      <span className={ITEM_CLASS}>
        <span aria-hidden>✓</span>{t("securePayment")}
      </span>
    </p>
  );
}
