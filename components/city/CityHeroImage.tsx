"use client";

// Клиентский компонент для hero-фото страницы города.
// Тот же паттерн, что уже есть в components/CityCardImage.tsx — там он
// давно есть, здесь (на главном, самом заметном фото страницы) его не было
// вообще. Без onError: если R2-файл city/{slug}.jpg ещё не залит (типичная
// ситуация для только что добавленного города — см. lib/photo.ts,
// cityPhotoSrc() строит URL по slug'у, не проверяя, что файл там реально
// есть), пользователь на мобильном видит маленькую сломанную иконку
// картинки в углу hero-блока вместо фона — секция выглядит пустой/битой.
// С onError — плавный откат на тот же градиентный фоллбэк, что и при
// полном отсутствии фото.
//
// Найдено 2026-11-10 при мобильном аудите: у Сан-Паулу/Осло/Манчестера
// (только что добавлены) city/{slug}.jpg не было в R2 → 404 на hero-фото.
// Точечно залито (scripts/fix-r2-hero-saopaulo-oslo-manchester-2026-11-10.mjs),
// но проблема системная — повторится для любого следующего нового города,
// если про R2-миграцию забудут. Этот компонент — защита от повтора.

import { useState } from "react";
import Image from "next/image";
import { isR2Src, isUnsplashSrc } from "@/lib/photo";

export function CityHeroImage({
  src,
  alt,
  gradient,
}: {
  src: string;
  alt: string;
  gradient: string;
}) {
  const [errored, setErrored] = useState(false);

  if (errored) {
    return (
      <div
        className={`absolute inset-0 bg-gradient-to-br ${gradient}`}
        aria-hidden
      />
    );
  }

  return (
    <Image
      src={src}
      alt={alt}
      fill
      priority
      fetchPriority="high"
      loading="eager"
      sizes="100vw"
      quality={72}
      placeholder="blur"
      blurDataURL="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAQAAAAECAIAAAAmkwkpAAAAEElEQVR42mOQUmSFIwbiOABphAQBZ5neoAAAAABJRU5ErkJggg=="
      className="object-cover"
      onError={() => setErrored(true)}
      unoptimized={isR2Src(src) || isUnsplashSrc(src)}
    />
  );
}
