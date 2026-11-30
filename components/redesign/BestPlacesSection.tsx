"use client";

import { useState } from "react";
import Image from "next/image";
import type { CityContent, PlaceType } from "@/lib/cities-content";
import { photoSrc, isR2Src, isUnsplashSrc } from "@/lib/photo";
import { typo } from "@/lib/typography";
import { CITY_PACKAGES, isUnlocked, useUnlocked } from "@/lib/unlocked";
import { PaymentModal } from "@/components/freemium/PaymentModal";

const TYPE_LABELS: Record<PlaceType, string> = {
  cafe: "Кафе",
  restaurant: "Ресторан",
  district: "Район",
  market: "Рынок",
  coworking: "Коворкинг",
  park: "Парк",
  attraction: "Достопримечательность",
};

function PlaceCard({ p }: { p: CityContent["best_places"][number] }) {
  const src = photoSrc(p.image_url ?? null, null, { w: 640, q: 80 });
  return (
    <div className="rounded-2xl border border-rd-line bg-rd-card overflow-hidden min-w-0">
      {src && (
        <div className="relative w-full h-[220px]">
          <Image
            src={src}
            alt={p.name}
            fill
            sizes="(max-width: 768px) 100vw, 380px"
            className="object-cover"
            unoptimized={isR2Src(src) || isUnsplashSrc(src)}
          />
        </div>
      )}
      <div className="p-5">
        <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2 mb-2.5">
          <h3 className="font-prata text-xl text-rd-ink leading-tight [text-wrap:pretty]">{p.name}</h3>
          <span className="shrink-0 ml-auto px-2.5 py-1 rounded-[100px] bg-rd-clay text-rd-copper-dark text-sm font-medium">
            {TYPE_LABELS[p.type]}
          </span>
        </div>
        <p className="text-rd-ink-soft text-sm leading-relaxed [text-wrap:pretty]">{typo(p.description)}</p>
      </div>
    </div>
  );
}

// Секция 18 «Лучшие места»: 2 бесплатно, остальные — закрытый блок с
// карточками-превью (79 ₽ / +50 ₽ до bundle) — та же механика, что на
// боевой BestPlaces.tsx (upsell к Bundle приоритетнее одиночного "places").
export function BestPlacesSection({
  slug,
  cityName,
  places,
}: {
  slug: string;
  cityName: string;
  places: CityContent["best_places"];
}) {
  const unlocked = useUnlocked(slug);
  const opened = isUnlocked(unlocked, "places");
  const [open, setOpen] = useState<"places" | "bundle" | null>(null);
  if (!places || places.length === 0) return null;
  const free = places.slice(0, 2);
  const locked = places.slice(2);
  const places_ = CITY_PACKAGES.places;
  const bundle = CITY_PACKAGES.bundle;
  const extra = bundle.price - places_.price;

  return (
    <div>
      <div className="grid md:grid-cols-2 gap-5">
        {free.map((p) => (
          <PlaceCard key={p.name} p={p} />
        ))}
      </div>

      {locked.length > 0 && (
        <div className="mt-5">
          {opened ? (
            <div className="grid md:grid-cols-2 gap-5">
              {locked.map((p) => (
                <PlaceCard key={p.name} p={p} />
              ))}
            </div>
          ) : (
            <div className="relative">
              <div className="grid md:grid-cols-2 gap-5 pointer-events-none select-none" style={{ filter: "blur(6px)" }} aria-hidden>
                {locked.slice(0, 3).map((p) => (
                  <PlaceCard key={p.name} p={p} />
                ))}
              </div>
              <div data-paywall-cta className="absolute inset-0 flex items-center justify-center px-4 bg-rd-sand/55">
                <div className="max-w-md w-full bg-rd-card/95 backdrop-blur-md border border-rd-copper-dark/35 rounded-[22px] p-6 text-center shadow-[0_24px_64px_-32px_rgba(30,42,18,0.35)]">
                  <h3 className="font-prata text-xl text-rd-ink mb-2">Ещё {locked.length} мест</h3>
                  <p className="text-rd-ink-soft text-sm mb-5">
                    Рестораны, рынки, коворкинги, скрытые районы — проверенные переехавшими.
                  </p>
                  <button
                    type="button"
                    onClick={() => setOpen("bundle")}
                    className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-[100px] bg-rd-copper text-rd-ink font-semibold min-h-[44px]"
                  >
                    Получить — {bundle.price}&nbsp;₽
                  </button>
                  <p className="mt-2 text-rd-muted text-sm">
                    или только места —{" "}
                    <button type="button" onClick={() => setOpen("places")} className="underline underline-offset-2 hover:text-rd-copper-dark">
                      {places_.price}&nbsp;₽
                    </button>
                    {" "}(+{extra}&nbsp;₽ и всё включено)
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
      <PaymentModal slug={slug} pkg={open} onClose={() => setOpen(null)} cityName={cityName} />
    </div>
  );
}
