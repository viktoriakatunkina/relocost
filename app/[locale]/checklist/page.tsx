import { getTranslations, setRequestLocale } from "next-intl/server";
import { ChecklistClient } from "@/components/checklist/ChecklistClient";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { Footer } from "@/components/Footer";
import { CrossLinks } from "@/components/CrossLinks";
import { CHECKLIST_STEPS } from "@/lib/checklist-data";
import { routing, type Locale } from "@/i18n/routing";
import { buildAlternates, buildOpenGraphDefaults, buildOgImage } from "@/lib/i18n-seo";
import { localizedPageMeta } from "@/lib/page-meta";

export const revalidate = 86400;

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata(
  props: {
    params: Promise<{ locale: Locale }>;
  }
) {
  const params = await props.params;
  const lm = localizedPageMeta("checklist", params.locale);
  return {
    title: lm?.title ?? "Чек-лист переезда за границу и по России 2026 — что не забыть | Relocost",
    description:
      lm?.description ?? "Пошаговый чек-лист переезда: документы, виза и ВНЖ, банк и карта, жильё, перевозка, связь и налоги. Отмечайте сделанное — список сохранится в браузере.",
    alternates: buildAlternates("/checklist", params.locale),
    openGraph: {
      ...buildOpenGraphDefaults("/checklist", params.locale),
      title: lm?.ogTitle ?? "Чек-лист переезда — что нужно сделать",
      description:
        lm?.ogDescription ?? "Пошаговый план переезда за границу и по России: до отъезда, по прибытии и в первый месяц.",
      type: "website",
      images: [buildOgImage("/checklist", params.locale, "Relocost — чек-лист переезда")],
    },
    twitter: {
      card: "summary_large_image",
      title: lm?.ogTitle ?? "Чек-лист переезда — что нужно сделать",
      description:
        lm?.ogDescription ?? "Пошаговый план переезда за границу и по России: до отъезда, по прибытии и в первый месяц.",
      images: [buildOgImage("/checklist", params.locale, "Relocost — чек-лист переезда")],
    },
  };
}

export default async function ChecklistPage(
  props: {
    params: Promise<{ locale: Locale }>;
  }
) {
  const params = await props.params;
  setRequestLocale(params.locale);
  const tc = await getTranslations("common");

  // HowTo-разметка по варианту «за границу» — сильный SEO-сигнал для интента
  // «как переехать за границу пошагово».
  const howToLd = {
    "@context": "https://schema.org",
    "@type": "HowTo",
    name: "Как переехать за границу: пошаговый чек-лист",
    description:
      "Полный план переезда за рубеж: документы, виза и ВНЖ, банк, жильё, связь и налоги.",
    step: CHECKLIST_STEPS.foreign.map((s, i) => ({
      "@type": "HowToStep",
      position: i + 1,
      name: s.title,
      text: s.description,
    })),
  };

  return (
    <main id="main-content" tabIndex={-1} className="pb-12 md:pb-24">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(howToLd) }}
      />
      <Breadcrumbs
        items={[{ name: tc("home"), href: "/" }, { name: "Чек-лист переезда" }]}
      />

      <section className="max-w-3xl mx-auto px-6 pt-12 pb-8 no-print">
        <span className="eyebrow">Планировщик</span>
        <h1 className="font-serif text-4xl md:text-6xl text-cream leading-[1.05] mt-6 mb-6">
          Чек-лист переезда
        </h1>
        <p className="text-brandy/80 text-lg max-w-2xl text-pretty">
          Пошаговый план, чтобы ничего не упустить — отдельно для переезда за
          границу и внутри России. Отмечайте сделанное: прогресс сохранится в
          этом браузере и будет ждать Вас при следующем заходе.
        </p>
      </section>

      {/* Печатный заголовок — виден только при печати */}
      <div className="print-only hidden max-w-3xl mx-auto px-6 pt-8 pb-4">
        <h1 style={{ fontSize: "20pt", fontWeight: "bold", marginBottom: "4pt" }}>
          Чек-лист переезда — Relocost.ru
        </h1>
        <p style={{ fontSize: "10pt", color: "#555", marginBottom: "12pt" }}>
          Пошаговый план переезда. Распечатано с relocost.ru
        </p>
      </div>

      <ChecklistClient initialVariant="foreign" />

      <div className="no-print">
        <CrossLinks
          links={[
            { href: "/search", label: "Подобрать город" },
            { href: "/match", label: "Подбор по приоритетам" },
            { href: "/rating", label: "Рейтинг городов" },
            { href: "/quiz", label: "Квиз" },
          ]}
        />
      </div>

      <div className="pt-16">
        <Footer />
      </div>
    </main>
  );
}
