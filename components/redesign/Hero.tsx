import Image from "next/image";
import type { City } from "@/lib/types";
import { cityPhotoSrc, isR2Src, isUnsplashSrc } from "@/lib/photo";
import { getVisa } from "@/lib/visa";
import { typo } from "@/lib/typography";

// Первый экран (ТЗ): телефон — фото 300px с H1 поверх, ниже описание, чипы,
// кнопки. Десктоп — текст слева, фото 520px справа. На тёмном фоне (pine).
export function Hero({
  city,
  name,
  intro,
  costIndex,
}: {
  city: City;
  name: string;
  intro: string | null;
  costIndex: number | null;
}) {
  const src = cityPhotoSrc(city.slug, city.image_url, city.unsplash_url, { w: 1200, q: 78 });
  const visa = getVisa(city);
  const chips = [
    city.climate,
    city.language,
    visa.label,
    city.population,
  ].filter(Boolean) as string[];

  return (
    <div className="bg-rd-pine text-rd-dark-text">
      {/* Фото — на всю ширину сверху на мобиле (без текста внутри — H1 ниже
          один на весь компонент, просто визуально "наезжает" на фото через
          отрицательный margin, а не второй <h1> поверх картинки). */}
      {src && (
        <div className="relative w-full h-[300px] md:hidden">
          <Image
            src={src}
            alt={`${name} — панорама города`}
            fill
            sizes="100vw"
            priority
            className="object-cover"
            unoptimized={isR2Src(src) || isUnsplashSrc(src)}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-rd-pine via-rd-pine/40 to-transparent" />
        </div>
      )}

      <div className="max-w-[1200px] mx-auto px-5 sm:px-8 xl:px-[clamp(2rem,calc((100vw-1200px)/2),7.5rem)] py-10 md:py-20">
        <div className="grid md:grid-cols-[minmax(0,1fr)_520px] gap-10 md:items-center">
          <div>
            <h1
              className={`font-prata text-[56px] md:text-[96px] leading-[1.02] md:leading-[0.98] text-rd-dark-heading mb-6 [text-wrap:balance] relative z-10 ${
                src ? "-mt-20 md:mt-0" : ""
              }`}
            >
              {name}
            </h1>
            {intro && (
              <p className="text-rd-dark-text text-lg md:text-xl leading-[1.5] max-w-xl [text-wrap:pretty]">
                {typo(intro)}
              </p>
            )}
            <div className="flex flex-wrap gap-2 mt-6">
              {chips.map((c) => (
                <span
                  key={c}
                  className="px-3.5 py-1.5 rounded-[100px] border border-rd-dark-caption/25 text-rd-dark-caption text-sm"
                >
                  {c}
                </span>
              ))}
              {costIndex != null && (
                <span className="px-3.5 py-1.5 rounded-[100px] bg-rd-copper/20 border border-rd-copper/40 text-rd-copper text-sm font-medium">
                  Индекс цен {costIndex} · Москва = 100
                </span>
              )}
            </div>
            <div className="flex flex-wrap gap-3 mt-8">
              <a
                href="#calculator"
                className="inline-flex items-center justify-center min-h-[54px] px-7 rounded-[14px] bg-rd-copper text-rd-ink font-semibold"
              >
                Посчитать бюджет
              </a>
              <a
                href="#packages"
                className="inline-flex items-center justify-center min-h-[54px] px-7 rounded-[14px] border border-rd-dark-caption/30 text-rd-dark-heading font-semibold"
              >
                Пакеты и цены
              </a>
            </div>
          </div>

          {src && (
            <div className="hidden md:block relative w-full h-[520px] rounded-[28px] overflow-hidden">
              <Image
                src={src}
                alt={`${name} — панорама города`}
                fill
                sizes="520px"
                priority
                className="object-cover"
                unoptimized={isR2Src(src) || isUnsplashSrc(src)}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
