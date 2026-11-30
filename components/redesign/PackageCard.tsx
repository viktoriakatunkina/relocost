"use client";

import { useState } from "react";
import { PaymentModal } from "@/components/freemium/PaymentModal";
import { PackageIcon } from "@/components/icons/PackageIcons";
import type { CityPackageType } from "@/lib/unlocked";

// Карточка пакета для раздела «Пакеты» (новый блок из ТЗ, секция 08).
// ВАЖНО (решение Виктории): без зачёркнутой «старой» цены — на сайте
// пакет "bundle" никогда реально не стоил 178 ₽, зачёркивать нечестно.
// Показываем только актуальную цену из lib/packages.ts.
export function PackageCard({
  slug,
  cityName,
  pkg,
  title,
  price,
  features,
  featured = false,
  unlocked = false,
}: {
  slug: string;
  cityName?: string;
  pkg: CityPackageType;
  title: string;
  price: number;
  features: string[];
  /** Выделенная как самая выгодная (bundle). */
  featured?: boolean;
  unlocked?: boolean;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div
      className={`flex flex-col rounded-[22px] p-7 md:p-8 border ${
        featured
          ? "bg-rd-ink text-rd-dark-heading border-rd-copper shadow-[0_24px_64px_-28px_rgba(30,42,18,0.45)] md:-translate-y-2"
          : "bg-rd-card text-rd-ink border-rd-line"
      }`}
    >
      {featured && (
        <span className="self-start mb-4 px-3 py-1 rounded-[100px] bg-rd-copper text-rd-ink text-sm font-semibold uppercase tracking-[0.1em]">
          Самое выгодное
        </span>
      )}
      <div
        className={`mb-4 ${featured ? "text-rd-copper" : "text-rd-copper-dark"}`}
        aria-hidden
      >
        <PackageIcon pkg={pkg} size={28} />
      </div>
      <h3 className="font-prata text-2xl mb-2">{title}</h3>
      <div className="font-prata text-[40px] leading-none mb-5 tabular-nums">
        {price}&nbsp;₽
      </div>
      <ul className="flex flex-col gap-2.5 mb-7 flex-1">
        {features.map((f) => (
          <li key={f} className="flex gap-2.5 text-sm leading-relaxed">
            <span
              className={`mt-1.5 w-1.5 h-1.5 rounded-full shrink-0 ${
                featured ? "bg-rd-copper" : "bg-rd-copper-dark"
              }`}
              aria-hidden
            />
            <span className={featured ? "text-rd-dark-text" : "text-rd-ink-soft"}>
              {f}
            </span>
          </li>
        ))}
      </ul>
      <button
        type="button"
        onClick={() => setOpen(true)}
        disabled={unlocked}
        className={`min-h-[48px] rounded-[14px] px-5 py-3 font-semibold transition ${
          unlocked
            ? "bg-rd-good-bg text-rd-good cursor-default"
            : featured
              ? "bg-rd-copper text-rd-ink hover:brightness-105"
              : "border border-rd-copper-dark text-rd-copper-dark hover:bg-rd-copper/10"
        }`}
      >
        {unlocked ? "Уже открыто" : `Купить — ${price} ₽`}
      </button>

      <PaymentModal slug={slug} pkg={open ? pkg : null} onClose={() => setOpen(false)} cityName={cityName} />
    </div>
  );
}
