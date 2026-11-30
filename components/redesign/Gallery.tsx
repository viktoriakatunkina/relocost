"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import type { GalleryPhoto } from "@/lib/types";
import { photoSrc, isLocalStorageUrl, isR2Src, isUnsplashSrc } from "@/lib/photo";
import { unsplashAuthorUrlWithUtm } from "@/lib/unsplash";

type Photo = { src: string; alt: string; name: string; credit: string | null };

function resolvePhotos(cityName: string, gallery: GalleryPhoto[] | null, unsplashUrl: string | null, authorName: string | null, authorUrl: string | null): Photo[] {
  const raw: GalleryPhoto[] =
    gallery && gallery.length > 0
      ? gallery.slice(0, 6)
      : unsplashUrl
        ? [{ u: unsplashUrl, n: authorName ?? "", h: authorUrl ?? "" }]
        : [];
  return raw
    .map((p, i) => {
      const src = isLocalStorageUrl(p.u)
        ? photoSrc(p.u, null, { w: 900, q: 82 })
        : photoSrc(null, p.u, { w: 900, q: 82 });
      if (!src) return null;
      return {
        src,
        alt: `${cityName} — фото ${i + 1}`,
        name: p.n,
        credit: unsplashAuthorUrlWithUtm(p.h || null),
      };
    })
    .filter((p): p is Photo => !!p);
}

// Мозаика «город в кадрах» (десктоп: 4 колонки, первое фото 2×2; телефон:
// первое на всю ширину, дальше по 2 в ряд) + лайтбокс по клику — закрытие
// по Esc и свайпу (ТЗ, секция 06 + «Интерактив и адаптив»).
export function Gallery({
  cityName,
  gallery,
  unsplashUrl,
  authorName,
  authorUrl,
}: {
  cityName: string;
  gallery: GalleryPhoto[] | null;
  unsplashUrl: string | null;
  authorName: string | null;
  authorUrl: string | null;
}) {
  const photos = resolvePhotos(cityName, gallery, unsplashUrl, authorName, authorUrl);
  const [lightbox, setLightbox] = useState<number | null>(null);

  useEffect(() => {
    if (lightbox === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightbox(null);
      if (e.key === "ArrowRight") setLightbox((i) => (i === null ? i : (i + 1) % photos.length));
      if (e.key === "ArrowLeft") setLightbox((i) => (i === null ? i : (i - 1 + photos.length) % photos.length));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightbox, photos.length]);

  if (photos.length === 0) return null;

  return (
    <>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4 auto-rows-[140px] md:auto-rows-[160px]">
        {photos.map((p, i) => (
          <button
            key={p.src + i}
            type="button"
            onClick={() => setLightbox(i)}
            className={`relative overflow-hidden rounded-2xl border border-rd-line group min-w-0 ${
              i === 0 ? "col-span-2 row-span-2" : ""
            }`}
            aria-label={`Открыть фото ${i + 1} крупнее`}
          >
            <Image
              src={p.src}
              alt={p.alt}
              fill
              sizes={i === 0 ? "(max-width: 768px) 100vw, 600px" : "(max-width: 768px) 50vw, 280px"}
              className="object-cover transition duration-500 group-hover:scale-[1.04]"
              unoptimized={isR2Src(p.src) || isUnsplashSrc(p.src)}
              loading="lazy"
            />
          </button>
        ))}
      </div>
      <p className="mt-4 text-sm text-rd-muted">
        Фото:{" "}
        <a
          href="https://unsplash.com/?utm_source=relocost&utm_medium=referral"
          target="_blank"
          rel="noopener noreferrer"
          className="hover:text-rd-copper-dark underline underline-offset-2"
        >
          Unsplash
        </a>
      </p>

      {lightbox !== null && (
        <div
          className="fixed inset-0 z-[70] bg-rd-ink/90 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`${cityName} — фото ${lightbox + 1} из ${photos.length}`}
          onClick={() => setLightbox(null)}
          onTouchStart={(e) => {
            const startX = e.touches[0].clientX;
            const handler = (ev: TouchEvent) => {
              const dx = ev.changedTouches[0].clientX - startX;
              if (Math.abs(dx) > 40) {
                setLightbox((i) =>
                  i === null ? i : dx > 0 ? (i - 1 + photos.length) % photos.length : (i + 1) % photos.length,
                );
              }
              window.removeEventListener("touchend", handler as EventListener);
            };
            window.addEventListener("touchend", handler as EventListener, { once: true });
          }}
        >
          <button
            type="button"
            onClick={() => setLightbox(null)}
            aria-label="Закрыть"
            className="absolute top-4 right-4 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full bg-rd-card/15 text-rd-dark-heading hover:bg-rd-card/25"
          >
            ×
          </button>
          <div
            className="relative w-full max-w-4xl aspect-[4/3]"
            onClick={(e) => e.stopPropagation()}
          >
            <Image
              src={photos[lightbox].src}
              alt={photos[lightbox].alt}
              fill
              sizes="90vw"
              className="object-contain"
              unoptimized={isR2Src(photos[lightbox].src) || isUnsplashSrc(photos[lightbox].src)}
            />
          </div>
          {photos[lightbox].name && (
            <p className="absolute bottom-5 left-1/2 -translate-x-1/2 text-rd-dark-caption text-sm">
              {photos[lightbox].credit ? (
                <a
                  href={photos[lightbox].credit!}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-rd-dark-heading underline underline-offset-2"
                  onClick={(e) => e.stopPropagation()}
                >
                  {photos[lightbox].name}
                </a>
              ) : (
                photos[lightbox].name
              )}
            </p>
          )}
        </div>
      )}
    </>
  );
}
