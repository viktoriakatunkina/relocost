"use client";

import { CITY_PACKAGES, CITY_COMPARISON_FEATURES, isUnlocked, useUnlocked } from "@/lib/unlocked";
import { PackageCard } from "./PackageCard";

// Секция 08 «Пакеты по городу» (новый блок из ТЗ). Состав каждой карточки —
// из настоящей таблицы сравнения lib/packages.ts (CITY_COMPARISON_FEATURES),
// не придуман. БЕЗ зачёркнутой "старой" цены — см. комментарий в PackageCard.tsx.
export function PackagesSection({ slug, cityName }: { slug: string; cityName: string }) {
  const unlocked = useUnlocked(slug);
  const featuresFor = (key: "places" | "budget" | "bundle") =>
    CITY_COMPARISON_FEATURES.filter((f) => f[key]).map((f) => f.label);

  return (
    <div className="grid md:grid-cols-3 gap-5 md:gap-6 items-stretch">
      <PackageCard
        slug={slug}
        cityName={cityName}
        pkg="places"
        title={CITY_PACKAGES.places.label}
        price={CITY_PACKAGES.places.price}
        features={featuresFor("places")}
        unlocked={isUnlocked(unlocked, "places")}
      />
      <PackageCard
        slug={slug}
        cityName={cityName}
        pkg="bundle"
        title={CITY_PACKAGES.bundle.label}
        price={CITY_PACKAGES.bundle.price}
        features={featuresFor("bundle")}
        featured
        unlocked={isUnlocked(unlocked, "bundle")}
      />
      <PackageCard
        slug={slug}
        cityName={cityName}
        pkg="budget"
        title={CITY_PACKAGES.budget.label}
        price={CITY_PACKAGES.budget.price}
        features={featuresFor("budget")}
        unlocked={isUnlocked(unlocked, "budget")}
      />
    </div>
  );
}
