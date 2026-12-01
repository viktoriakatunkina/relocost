// R-26 (SEO-аудит 2026-11-30): на /en и /uz у страниц с переведённым
// интерфейсом title и description оставались русскими при html lang=en/uz —
// ложный языковой сигнал для поисковиков и мусор в сниппете. Здесь лежат
// переводы метаданных только для страниц, интерфейс которых реально переведён
// (messages/en|uz.json). Страницы без перевода (list, tariffs, contacts, embed,
// about, blog, news, compare) этим не занимаются: их en/uz отдаются русской
// версией через proxy.ts (UNTRANSLATED_SECTION).
//
// Для ru возвращаем null — страницы оставляют свои русские тексты как есть.
import type { Locale } from "@/i18n/routing";

export type MetaPageKey = "site" | "rating" | "quiz" | "checklist" | "search" | "match" | "countries";

export type LocalizedPageMeta = {
  title: string;
  description: string;
  ogTitle: string;
  ogDescription: string;
};

type Vars = { cityCount?: number; countryCount?: number };

type Builder = (v: Required<Vars>) => LocalizedPageMeta;

const BUILDERS: Record<MetaPageKey, Record<"en" | "uz", Builder>> = {
  site: {
    en: ({ cityCount }) => ({
      title: "Relocost — cost of living calculator for people who relocate",
      description: `Calculate a realistic monthly budget in any city: rent, food, transport, visa. Prices and guides for ${cityCount} cities in Russia and abroad.`,
      ogTitle: "Relocost — cost of living calculator for people who relocate",
      ogDescription: `Calculate a realistic monthly budget in any city. Prices and guides for ${cityCount} cities in Russia and abroad.`,
    }),
    uz: ({ cityCount }) => ({
      title: "Relocost — ko'chib o'tuvchilar uchun yashash narxi kalkulyatori",
      description: `Istalgan shahardagi real oylik byudjetni hisoblang: ijara, oziq-ovqat, transport, viza. Rossiya va xorijdagi ${cityCount} ta shahar bo'yicha narxlar va qo'llanmalar.`,
      ogTitle: "Relocost — ko'chib o'tuvchilar uchun yashash narxi kalkulyatori",
      ogDescription: `Istalgan shahardagi real oylik byudjetni hisoblang. Rossiya va xorijdagi ${cityCount} ta shahar bo'yicha narxlar va qo'llanmalar.`,
    }),
  },
  rating: {
    en: ({ cityCount }) => ({
      title: `Where to move: ranking of ${cityCount}+ cities by cost and climate 2026 | Relocost`,
      description: `An honest ranking of cities for relocation, without invented safety or healthcare scores: only what is actually measured — cost, climate, visa, infrastructure. Sort and compare ${cityCount}+ destinations.`,
      ogTitle: `Where to move: ranking of ${cityCount}+ cities`,
      ogDescription: "An honest ranking without invented scores: affordability, climate, visa and infrastructure only.",
    }),
    uz: ({ cityCount }) => ({
      title: `Qayerga ko'chib o'tish yaxshi: ${cityCount}+ shaharning narx va iqlim bo'yicha reytingi 2026 | Relocost`,
      description: `Ko'chib o'tish uchun shaharlarning halol reytingi, o'ylab topilgan xavfsizlik va tibbiyot ballarisiz: faqat haqiqatan o'lchangan narsalar — narx, iqlim, viza, infratuzilma. ${cityCount}+ yo'nalishni saralang va solishtiring.`,
      ogTitle: `Qayerga ko'chib o'tish yaxshi: ${cityCount}+ shahar reytingi`,
      ogDescription: "O'ylab topilgan ballarsiz halol reyting: hamyonbop narx, iqlim, viza va infratuzilma.",
    }),
  },
  quiz: {
    en: () => ({
      title: "Where to move — take the one-minute quiz | Relocost",
      description: "Not sure where to move? Answer 6 questions about budget, climate and priorities and get a personal shortlist of cities to live in abroad or in Russia.",
      ogTitle: "Quiz: where should you move?",
      ogDescription: "6 questions about budget, climate and priorities — and a personal shortlist of cities.",
    }),
    uz: () => ({
      title: "Qayerga ko'chib o'tish kerak — bir daqiqalik testdan o'ting | Relocost",
      description: "Qayerga ko'chib o'tishni bilmayapsizmi? Byudjet, iqlim va ustuvorliklar haqidagi 6 ta savolga javob bering va xorijda yoki Rossiyada yashash uchun shaxsiy shaharlar tanlovini oling.",
      ogTitle: "Test: qayerga ko'chib o'tasiz?",
      ogDescription: "Byudjet, iqlim va ustuvorliklar haqida 6 ta savol — va shaxsiy shaharlar tanlovi.",
    }),
  },
  checklist: {
    en: () => ({
      title: "Moving checklist for abroad and within Russia 2026 — what not to forget | Relocost",
      description: "A step-by-step moving checklist: documents, visa and residence permit, bank and card, housing, shipping, phone and taxes. Tick off what is done — the list is saved in your browser.",
      ogTitle: "Moving checklist — what to do",
      ogDescription: "A step-by-step relocation plan abroad and within Russia: before departure, on arrival and in the first month.",
    }),
    uz: () => ({
      title: "Chet elga va Rossiya ichida ko'chish chek-listi 2026 — nimani unutmaslik kerak | Relocost",
      description: "Bosqichma-bosqich ko'chish chek-listi: hujjatlar, viza va yashash ruxsatnomasi, bank va karta, uy-joy, yuk tashish, aloqa va soliqlar. Bajarilganini belgilang — ro'yxat brauzeringizda saqlanadi.",
      ogTitle: "Ko'chish chek-listi — nima qilish kerak",
      ogDescription: "Chet elga va Rossiya ichida ko'chishning bosqichma-bosqich rejasi: jo'nashdan oldin, kelgach va birinchi oyda.",
    }),
  },
  search: {
    en: ({ cityCount, countryCount }) => ({
      title: "City search for relocation — Russia and abroad | Relocost",
      description: `Find a city by budget, climate and visa rules for Russians: ${cityCount} destinations in ${countryCount} countries with real rent, food and transport prices and a relocation difficulty score.`,
      ogTitle: "City search for relocation — Relocost",
      ogDescription: `Find a city by budget, climate and visa: ${cityCount} destinations in ${countryCount} countries.`,
    }),
    uz: ({ cityCount, countryCount }) => ({
      title: "Ko'chish uchun shahar qidirish — Rossiya va xorij | Relocost",
      description: `Byudjet, iqlim va viza bo'yicha shahar toping: ${countryCount} ta davlatdagi ${cityCount} ta yo'nalish, ijara, oziq-ovqat va transportning real narxlari hamda ko'chish murakkabligi bahosi bilan.`,
      ogTitle: "Ko'chish uchun shahar qidirish — Relocost",
      ogDescription: `Byudjet, iqlim va viza bo'yicha shahar toping: ${countryCount} ta davlatdagi ${cityCount} ta yo'nalish.`,
    }),
  },
  match: {
    en: ({ cityCount }) => ({
      title: "City match for relocation by your priorities | Relocost",
      description: `Say what matters — budget, climate, safety, the sea — and get a personal ranking of cities. The algorithm picks the best matches from ${cityCount}+ destinations.`,
      ogTitle: "City match for relocation",
      ogDescription: "A personal matching algorithm: budget, climate, safety, sea and internet.",
    }),
    uz: ({ cityCount }) => ({
      title: "Ustuvorliklaringiz bo'yicha ko'chish uchun shahar tanlash | Relocost",
      description: `Nima muhimligini ko'rsating — byudjet, iqlim, xavfsizlik, dengiz — va shaharlarning shaxsiy reytingini oling. Algoritm ${cityCount}+ yo'nalish orasidan eng mosini tanlaydi.`,
      ogTitle: "Ko'chish uchun shahar tanlash",
      ogDescription: "Shaxsiy tanlash algoritmi: byudjet, iqlim, xavfsizlik, dengiz va internet.",
    }),
  },
  countries: {
    en: ({ countryCount }) => ({
      title: "Countries to move to in 2026 — guides and prices | Relocost",
      description: `${countryCount} countries for relocation from Russia: Georgia, Armenia, Turkey, Cyprus, Serbia, Thailand and others. Cost of living, visas and cities.`,
      ogTitle: "Countries to move to in 2026 — guides and prices",
      ogDescription: `${countryCount} countries for relocation from Russia: prices, visas and cities.`,
    }),
    uz: ({ countryCount }) => ({
      title: "2026-yilda ko'chib o'tish uchun davlatlar — qo'llanmalar va narxlar | Relocost",
      description: `Rossiyadan ko'chish uchun ${countryCount} ta davlat: Gruziya, Armaniston, Turkiya, Kipr, Serbiya, Tailand va boshqalar. Yashash narxlari, vizalar va shaharlar.`,
      ogTitle: "2026-yilda ko'chib o'tish uchun davlatlar — qo'llanmalar va narxlar",
      ogDescription: `Rossiyadan ko'chish uchun ${countryCount} ta davlat: narxlar, vizalar va shaharlar.`,
    }),
  },
};

/** Переведённые метаданные для en/uz; для ru — null (страница держит свои русские тексты). */
export function localizedPageMeta(
  page: MetaPageKey,
  locale: Locale,
  vars: Vars = {},
): LocalizedPageMeta | null {
  if (locale !== "en" && locale !== "uz") return null;
  return BUILDERS[page][locale]({ cityCount: vars.cityCount ?? 0, countryCount: vars.countryCount ?? 0 });
}
