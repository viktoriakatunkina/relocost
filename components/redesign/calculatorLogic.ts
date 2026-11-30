import type { Price, PriceCategory } from "@/lib/types";

// ---------------------------------------------------------------------------
// Логика расчёта Эконом/Стандарт/Комфорт — СКОПИРОВАНА без изменений из
// components/city/Calculator.tsx (боевая страница), т.к. та функция не
// экспортируется из lib/ и менять боевой компонент нельзя (ТЗ, правило
// «Боевую /city/[slug] не трогать»). Любая правка реальных коэффициентов
// должна вноситься синхронно в обоих местах — см. components/city/Calculator.tsx.
// ---------------------------------------------------------------------------

export type Lifestyle = "econom" | "standard" | "comfort";

export const LIFESTYLE_OPTIONS: Array<{ id: Lifestyle; label: string; hint: string }> = [
  { id: "econom", label: "Эконом", hint: "Окраина, готовим дома, общественный транспорт." },
  { id: "standard", label: "Стандарт", hint: "Окраина или ближе к центру, иногда кафе и такси." },
  { id: "comfort", label: "Комфорт", hint: "Квартира в центре, кафе пару раз в неделю, такси регулярно." },
];

const CATEGORY_LABELS: Record<string, string> = {
  rent: "Аренда",
  food: "Еда и продукты",
  transport: "Транспорт",
  utilities: "ЖКХ и связь",
};

function pick<T>(arr: T[], match: (x: T) => boolean): T | undefined {
  return arr.find(match);
}

export function lineMinMax(prices: Record<PriceCategory, Price[]>, lifestyle: Lifestyle) {
  const rent = prices.rent ?? [];
  const food = prices.food ?? [];
  const transport = prices.transport ?? [];
  const utilities = prices.utilities ?? [];

  const okraina = pick(rent, (p) => p.item_name_ru.includes("окраине"));
  const centerOne = pick(rent, (p) => p.item_name_ru.includes("1-комн. квартира в центре"));
  const room = pick(rent, (p) => p.item_name_ru === "Комната");

  const groceries = pick(food, (p) => p.item_name_ru.includes("Продукты"));
  const lunch = pick(food, (p) => p.item_name_ru.includes("Обед в кафе"));
  const dinner = pick(food, (p) => p.item_name_ru.includes("Ужин на двоих"));
  const coffee = pick(food, (p) => p.item_name_ru === "Капучино");

  const monthlyPass = pick(transport, (p) => p.item_name_ru.includes("проездной"));
  const taxi = pick(transport, (p) => p.item_name_ru.includes("Такси"));

  const ghk = pick(utilities, (p) => p.item_name_ru.startsWith("ЖКХ"));
  const internet = pick(utilities, (p) => p.item_name_ru.includes("Домашний"));
  const mobile = pick(utilities, (p) => p.item_name_ru.includes("Мобильная"));

  const sum = (arr: Array<Price | undefined>, take: "min" | "max") =>
    arr.reduce((acc, p) => acc + (p ? (take === "min" ? p.price_min : p.price_max) : 0), 0);

  let lines: { category: string; label: string; min: number; max: number }[] = [];

  if (lifestyle === "econom") {
    const rentMin = room?.price_min ?? okraina?.price_min ?? 0;
    const rentMax = okraina?.price_min ?? rentMin;
    lines = [
      { category: "rent", label: CATEGORY_LABELS.rent, min: rentMin, max: rentMax },
      { category: "food", label: CATEGORY_LABELS.food, min: groceries?.price_min ?? 0, max: groceries?.price_max ?? 0 },
      { category: "transport", label: CATEGORY_LABELS.transport, min: monthlyPass?.price_min ?? 0, max: monthlyPass?.price_max ?? 0 },
      { category: "utilities", label: CATEGORY_LABELS.utilities, min: sum([ghk, internet, mobile], "min"), max: sum([ghk, internet, mobile], "max") },
    ];
  } else if (lifestyle === "standard") {
    lines = [
      { category: "rent", label: CATEGORY_LABELS.rent, min: okraina?.price_min ?? 0, max: okraina?.price_max ?? 0 },
      {
        category: "food",
        label: CATEGORY_LABELS.food + " + 4 обеда в кафе",
        min: (groceries?.price_min ?? 0) + 4 * (lunch?.price_min ?? 0),
        max: (groceries?.price_max ?? 0) + 4 * (lunch?.price_max ?? 0),
      },
      {
        category: "transport",
        label: CATEGORY_LABELS.transport + " + 6 поездок такси",
        min: (monthlyPass?.price_min ?? 0) + 6 * (taxi?.price_min ?? 0),
        max: (monthlyPass?.price_max ?? 0) + 6 * (taxi?.price_max ?? 0),
      },
      { category: "utilities", label: CATEGORY_LABELS.utilities, min: sum([ghk, internet, mobile], "min"), max: sum([ghk, internet, mobile], "max") },
    ];
  } else {
    lines = [
      { category: "rent", label: CATEGORY_LABELS.rent + " в центре", min: centerOne?.price_min ?? okraina?.price_max ?? 0, max: centerOne?.price_max ?? 0 },
      {
        category: "food",
        label: CATEGORY_LABELS.food + " + 8 обедов и 4 ужина",
        min: (groceries?.price_min ?? 0) + 8 * (lunch?.price_min ?? 0) + 4 * (dinner?.price_min ?? 0) + 8 * (coffee?.price_min ?? 0),
        max: (groceries?.price_max ?? 0) + 8 * (lunch?.price_max ?? 0) + 4 * (dinner?.price_max ?? 0) + 8 * (coffee?.price_max ?? 0),
      },
      {
        category: "transport",
        label: CATEGORY_LABELS.transport + " + 20 такси",
        min: (monthlyPass?.price_min ?? 0) + 20 * (taxi?.price_min ?? 0),
        max: (monthlyPass?.price_max ?? 0) + 20 * (taxi?.price_max ?? 0),
      },
      {
        category: "utilities",
        label: CATEGORY_LABELS.utilities,
        min: sum([ghk, internet, mobile], "max"),
        max: Math.round(sum([ghk, internet, mobile], "max") * 1.2),
      },
    ];
  }

  const totalMin = lines.reduce((a, l) => a + l.min, 0);
  const totalMax = lines.reduce((a, l) => a + l.max, 0);
  return { lines, totalMin, totalMax };
}
