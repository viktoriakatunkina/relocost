import createNextIntlPlugin from "next-intl/plugin";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

// next-intl: путь к i18n/request.ts (конфиг запроса с загрузкой словарей).
const withNextIntl = createNextIntlPlugin("./i18n/request.ts");

const __dirname = dirname(fileURLToPath(import.meta.url));

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Выключает заголовок "X-Powered-By: Next.js" на каждом ответе — лишний
  // фингерпринт стека без функциональной пользы (не влияет на рантайм/сборку).
  poweredByHeader: false,

  // Этот репозиторий — git worktree внутри `.claude/worktrees/...` того же
  // relocost/, у родителя тоже есть package-lock.json → Next 16 находит ДВА
  // лок-файла и сам угадывает workspace root (предупреждение "inferred your
  // workspace root, but it may not be correct"). Явно фиксируем корень на
  // сам проект, чтобы file tracing не цеплял файлы снаружи этой директории.
  outputFileTracingRoot: __dirname,

  // Деплой на Node-VPS: nginx + systemd + `next start` читает обычный .next.
  // Без output:"standalone" — он несовместим с `next start` и ломал запуск.

  // Низкопамятная сборка (флаг LOWMEM_BUILD=1, его ставит deploy-lowmem.sh):
  // генерим страницы по одной, без worker-потоков (cpus:1, workerThreads:false).
  // На 8-ГБ Mac параллельная сборка 1549 страниц уходит в OOM-kill — порционный
  // режим резко снижает пиковую память (медленнее, но доходит до конца).
  // На обычных машинах флаг не ставится → сборка идёт штатно, в полную силу.
  ...(process.env.LOWMEM_BUILD
    ? { experimental: { workerThreads: false, cpus: 1 } }
    : {}),

  // Лимит генерации одной статической страницы. Дефолт Next.js — 60 сек. При
  // одно­поточной сборке (cpus:1) страницы генерятся последовательно, и один
  // медленный запрос в Supabase (статемент-таймаут 57014 на en/uz) стопорит всю
  // очередь — голова очереди упирается в 60 сек и сборка падает на случайной
  // блог-странице. 300 сек дают очереди время разгрестись. На быстрых машинах
  // страница строится за миллисекунды, так что лимит там не срабатывает.
  staticPageGenerationTimeout: 300,

  // 301-редиректы дублей блога переехали в proxy.ts (Map, O(1) лукап;
  // бывший middleware.ts — переименован кодомодом апгрейда на Next 16,
  // логика 1:1 та же) — 793 записи × 2 варианта пути (ru + en|uz)
  // генерировали здесь ~1490 custom routes и Next.js на билде предупреждал
  // "total number of custom routes exceeds 1000, this can reduce
  // performance" (redirects() матчит последовательным перебором). См.
  // proxy.ts, blogRedirectsMap.
  async redirects() {
    // Дубль города (2026-09-11): `chiangmai` и `chiang-mai` — один и тот же
    // Чиангмай двумя записями в cities (см. комментарий в lib/country-cost.ts,
    // где агрегатор по странам уже давно схлопывал их вручную). Оставляем
    // chiang-mai (богаче: галерея, 64 цены, маршруты+места пилотного батча),
    // редиректим тонкий дубль на него — DB-запись chiangmai удалена.
    const cityDupes = [
      {
        source: "/city/chiangmai/:path*",
        destination: "/city/chiang-mai/:path*",
        permanent: true,
      },
      {
        source: "/:locale(en|uz)/city/chiangmai/:path*",
        destination: "/:locale/city/chiang-mai/:path*",
        permanent: true,
      },
    ];

    return cityDupes;
  },

  images: {
    remotePatterns: [
      {
        // Supabase Storage (bucket photos) — основной источник фото.
        // Доступен с российского VPS, в отличие от images.unsplash.com.
        protocol: "https",
        hostname: "ftkyoneazoqlkrpisdef.supabase.co",
        pathname: "/storage/v1/object/public/**",
      },
      {
        // Фолбэк/dev: используется, пока local-колонки не заполнены.
        protocol: "https",
        hostname: "images.unsplash.com",
        pathname: "/**",
      },
      {
        // Cloudflare R2 публичный bucket (pub-*.r2.dev).
        // Подключается при NEXT_PUBLIC_R2_URL. Fallback при Supabase egress quota.
        protocol: "https",
        hostname: "*.r2.dev",
        pathname: "/**",
      },
    ],
    // Только WebP. AVIF кодируется в разы тяжелее и на 2-ядерном VPS обложка
    // (1600px) оптимизировалась по несколько секунд — отсюда «долго грузится».
    formats: ["image/webp"],
    // Кэш оптимизированных картинок держим дольше, чтобы повторные заходы
    // не пересобирали их заново.
    minimumCacheTTL: 2592000,
    // Next 16: дефолт images.qualities сузился до [75]. CityHero.tsx — единственное
    // место в проекте, где задан quality={72} (components/city/CityHero.tsx) —
    // без явного добавления сюда next/image на билде кидал бы ошибку на этом
    // значении.
    qualities: [75, 72],
  },
};

export default withNextIntl(nextConfig);
