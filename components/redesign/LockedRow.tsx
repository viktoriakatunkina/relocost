"use client";

import { useState } from "react";
import {
  CITY_PACKAGES,
  isUnlocked,
  useUnlocked,
  type CityPackageType,
} from "@/lib/unlocked";
import { PaymentModal } from "@/components/freemium/PaymentModal";
import { PackageIcon } from "@/components/icons/PackageIcons";

// ---------------------------------------------------------------------------
// Единый «замок» нового макета: контент размыт (filter: blur), поверх —
// карточка с ценой и кнопкой. Логика разблокировки и сам платёжный поток
// (ЮKassa) — НЕ переписаны, это те же lib/unlocked.ts + <PaymentModal>, что
// на боевой странице (см. ТЗ «Жёсткие правила»: не переписывать логику
// ЮKassa). Меняется только визуальная обёртка — новые токены rd-*.
// ---------------------------------------------------------------------------
export function LockedRow({
  slug,
  pkg,
  cityName,
  hint,
  children,
  hideUnderlay = false,
}: {
  slug: string;
  pkg: CityPackageType;
  cityName?: string;
  hint?: string;
  children: React.ReactNode;
  /** Контент полностью скрыт (не просто размыт) — для узких блоков, где
   *  размытый текст торчит из-под карточки (тот же приём, что в LockedSection). */
  hideUnderlay?: boolean;
}) {
  const unlocked = useUnlocked(slug);
  const opened = isUnlocked(unlocked, pkg);
  const [open, setOpen] = useState(false);
  const meta = CITY_PACKAGES[pkg];

  if (opened) return <>{children}</>;

  return (
    <>
      <div className="relative">
        <div
          aria-hidden
          className={`pointer-events-none select-none ${hideUnderlay ? "invisible" : ""}`}
          style={hideUnderlay ? undefined : { filter: "blur(6px)" }}
        >
          {children}
        </div>
        <div
          data-paywall-cta
          className="absolute inset-0 flex items-center justify-center px-4 bg-rd-sand/55"
        >
          <div className="max-w-md w-full bg-rd-card/95 backdrop-blur-md border border-rd-copper/35 rounded-[22px] p-6 md:p-7 text-center shadow-[0_24px_64px_-32px_rgba(30,42,18,0.35)]">
            <div className="mb-3 flex justify-center text-rd-copper-dark" aria-hidden>
              <PackageIcon pkg={pkg} size={30} />
            </div>
            <h3 className="font-prata text-xl text-rd-ink mb-2">{meta.label}</h3>
            {hint && (
              <p className="text-rd-ink-soft text-sm mb-5 leading-relaxed">{hint}</p>
            )}
            <button
              type="button"
              onClick={() => setOpen(true)}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-[100px] bg-rd-copper text-rd-ink font-semibold min-h-[44px] transition hover:brightness-105"
            >
              Получить — {meta.price}&nbsp;₽
            </button>
          </div>
        </div>
      </div>
      <PaymentModal slug={slug} pkg={open ? pkg : null} onClose={() => setOpen(false)} cityName={cityName} />
    </>
  );
}
