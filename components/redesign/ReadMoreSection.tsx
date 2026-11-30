import Image from "next/image";
import { Link } from "@/i18n/navigation";
import type { BlogPostCard } from "@/lib/blog";
import type { CityWithMinRent, City } from "@/lib/types";
import { formatRub } from "@/lib/cities";
import { cityPhotoSrc, isR2Src, isUnsplashSrc } from "@/lib/photo";

// Секция 25 «Читайте также, похожие, сравнения»: 3 статьи с фото, похожие
// города чипами-карточками, ссылки на прямые сравнения.
export function ReadMoreSection({
  current,
  posts,
  similar,
  isForeign,
}: {
  current: City;
  posts: BlogPostCard[];
  similar: CityWithMinRent[];
  isForeign: boolean;
}) {
  const pairs = similar.slice(0, 4).map((c) => {
    const [a, b] = [current.slug, c.slug].sort();
    return { target: c, pairSlug: `${a}-vs-${b}` };
  });

  return (
    <div className="space-y-12">
      {posts.length > 0 && (
        <div>
          <h3 className="font-prata text-2xl text-rd-ink mb-5">Читайте также</h3>
          <div className={`grid gap-5 ${posts.length === 1 ? "max-w-xl" : posts.length === 2 ? "sm:grid-cols-2" : "sm:grid-cols-2 lg:grid-cols-3"}`}>
            {posts.map((p) => (
              <Link
                key={p.slug}
                href={`/blog/${p.slug}`}
                className="group rounded-2xl border border-rd-line bg-rd-card overflow-hidden min-w-0"
              >
                {p.cover_url && (
                  <div className="relative w-full h-40">
                    <Image
                      src={p.cover_url}
                      alt={p.title}
                      fill
                      sizes="(max-width: 768px) 100vw, 360px"
                      className="object-cover transition group-hover:scale-[1.03]"
                      unoptimized={isR2Src(p.cover_url) || isUnsplashSrc(p.cover_url)}
                    />
                  </div>
                )}
                <div className="p-4">
                  <p className="text-rd-ink font-medium leading-snug [text-wrap:pretty]">{p.title}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {similar.length > 0 && (
        <div>
          <h3 className="font-prata text-2xl text-rd-ink mb-1">Похожие направления</h3>
          <p className="text-rd-muted text-sm mb-5">
            {isForeign ? "Другие города за рубежом, которые часто рассматривают вместе." : "Другие города России, которые часто рассматривают вместе."}
          </p>
          <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-none -mx-5 px-5 sm:mx-0 sm:px-0 sm:flex-wrap">
            {similar.map((c) => {
              const src = cityPhotoSrc(c.slug, c.image_url, c.unsplash_url, { w: 200, q: 70 });
              return (
                <Link
                  key={c.id}
                  href={`/city/${c.slug}`}
                  className="shrink-0 flex items-center gap-3 pr-4 pl-2 py-2 rounded-[100px] border border-rd-line bg-rd-card hover:border-rd-copper-dark/40 transition"
                >
                  {src && (
                    <span className="relative w-9 h-9 rounded-full overflow-hidden shrink-0">
                      <Image src={src} alt={c.name_ru} fill sizes="36px" className="object-cover" unoptimized={isR2Src(src) || isUnsplashSrc(src)} />
                    </span>
                  )}
                  <span className="text-sm text-rd-ink whitespace-nowrap">
                    {c.name_ru} <span className="text-rd-muted">от {formatRub(c.min_rent)}</span>
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      )}

      {pairs.length > 0 && (
        <div>
          <h3 className="font-prata text-2xl text-rd-ink mb-5">
            {current.name_ru} рядом с другим городом
          </h3>
          <div className="flex flex-wrap gap-2.5">
            {pairs.map(({ target, pairSlug }) => (
              <Link
                key={pairSlug}
                href={`/compare/${pairSlug}`}
                className="px-4 py-2.5 rounded-[100px] border border-rd-line bg-rd-card text-rd-ink-soft hover:text-rd-copper-dark hover:border-rd-copper-dark/40 transition text-sm"
              >
                {current.name_ru} или {target.name_ru}
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
