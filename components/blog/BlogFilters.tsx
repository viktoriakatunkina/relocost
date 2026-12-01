"use client";

import { useState, useMemo, useEffect, useCallback, useRef } from "react";
import type { BlogPostCard } from "@/lib/blog";
import { BlogCard } from "./BlogCard";
import { TagFilterBar } from "./TagFilterBar";

// 24 = ARCHIVE_PAGE_SIZE: страница 1 ленты совпадает с первой страницей архива
// (/blog/page/1 редиректит на /blog), поэтому 24 свежие статьи видны краулеру
// ссылками в HTML, а архив с /blog/page/2 продолжает без пропусков.
const PAGE_SIZE = 24;

// R-42 (SEO-аудит 2026-11-30): раньше сюда сериализовались все ~2200 карточек
// статей, и HTML /blog весил около 1 МБ (в RSC-пейлоаде). Теперь сервер
// отдаёт только первую страницу (initialPosts), счётчики тегов и общее число
// статей; полный список подгружается из /api/blog-cards при первом
// взаимодействии (поиск, тег, переход на другую страницу, ?tag= в URL).
export function BlogFilters({
  initialPosts,
  tagCounts,
  totalCount,
}: {
  initialPosts: BlogPostCard[];
  tagCounts: [string, number][];
  totalCount: number;
}) {
  const [all, setAll] = useState<BlogPostCard[] | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [activeTag, setActiveTag] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);

  // Один запрос за раз: фокус и каждый введённый символ вызывают ensureAll, без
  // флага «в полёте» набор слова запускал бы десяток параллельных загрузок.
  // После ошибки следующее действие пользователя пробует загрузить снова.
  const inFlight = useRef(false);
  const ensureAll = useCallback(() => {
    if (all || inFlight.current) return;
    inFlight.current = true;
    setLoadFailed(false);
    fetch("/api/blog-cards")
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((rows: BlogPostCard[]) => setAll(rows))
      .catch(() => setLoadFailed(true))
      .finally(() => {
        inFlight.current = false;
      });
  }, [all]);

  // Ссылка на тег со страницы статьи (/blog/[slug]) ведёт на
  // /blog?tag=.... Читаем параметр вручную через window.location (не
  // useSearchParams) и только внутри useEffect — тот же приём, что уже
  // используется в QuizClient.tsx/MatchClient.tsx для ?r= — чтобы не
  // требовать Suspense-границу и не ломать статическую генерацию страницы.
  // Первый рендер одинаков у всех (без фильтра), тег подставляется сразу
  // после монтирования, и только если он реально есть среди тегов.
  useEffect(() => {
    const tag = new URLSearchParams(window.location.search).get("tag");
    if (tag && tagCounts.some(([t]) => t === tag)) {
      setActiveTag(tag);
      ensureAll();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- читаем URL только при монтировании
  }, []);

  const ready = all !== null;
  const source = all ?? initialPosts;
  const normalizedQuery = query.trim().toLowerCase();
  const filtered = useMemo(
    () =>
      source.filter(
        (p) =>
          (!activeTag || p.tag === activeTag) &&
          (!normalizedQuery || p.title.toLowerCase().includes(normalizedQuery)),
      ),
    [source, activeTag, normalizedQuery],
  );
  // Пока полный список не загружен, считаем страницы по общему числу статей.
  const filteredCount = ready || activeTag || normalizedQuery ? filtered.length : totalCount;
  const waiting = !ready && !loadFailed && (activeTag !== null || normalizedQuery !== "" || page > 1);

  const totalPages = Math.max(1, Math.ceil((ready || activeTag || normalizedQuery ? filtered.length : totalCount) / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  function handleTagChange(tag: string | null) {
    if (tag) ensureAll();
    setActiveTag(tag);
    setPage(1);
  }

  function handleQueryChange(value: string) {
    ensureAll();
    setQuery(value);
    setPage(1);
  }

  return (
    <>
      <div className="mb-6 max-w-md">
        <input
          type="text"
          value={query}
          onChange={(e) => handleQueryChange(e.target.value)}
          onFocus={ensureAll}
          placeholder="Поиск по заголовкам статей…"
          aria-label="Поиск по заголовкам статей"
          className="w-full px-5 py-3 rounded-pill bg-surface text-cream placeholder-brandy/50 text-sm border hairline focus:border-copper focus:outline-none [color-scheme:dark]"
        />
      </div>

      <TagFilterBar
        tagCounts={tagCounts}
        activeTag={activeTag}
        onChange={handleTagChange}
      />

      {/* Счётчик */}
      {filteredCount > 0 && !waiting && (
        <p className="text-brandy/50 text-sm mb-6">
          {filteredCount} {pluralPosts(filteredCount)}
          {totalPages > 1 && ` — страница ${safePage} из ${totalPages}`}
        </p>
      )}

      {/* Список статей */}
      {waiting ? (
        <p className="text-brandy/70 text-center py-12">Загружаем статьи…</p>
      ) : loadFailed && !ready && (activeTag || normalizedQuery || page > 1) ? (
        <p className="text-brandy/70 text-center py-12">
          Не удалось загрузить список статей. Обновите страницу и попробуйте ещё раз.
        </p>
      ) : paginated.length === 0 ? (
        <p className="text-brandy/70 text-center py-12">
          {normalizedQuery
            ? "По этому запросу ничего не нашлось."
            : "В этой категории пока нет статей."}
        </p>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {paginated.map((p) => (
            <BlogCard key={p.id} post={p} />
          ))}
        </div>
      )}

      {/* Пагинация */}
      {totalPages > 1 && (
        <Pagination
          current={safePage}
          total={totalPages}
          onChange={(p) => {
            ensureAll();
            setPage(p);
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
        />
      )}
    </>
  );
}

// Склонение
function pluralPosts(n: number): string {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return "статья";
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return "статьи";
  return "статей";
}

function Pagination({
  current,
  total,
  onChange,
}: {
  current: number;
  total: number;
  onChange: (page: number) => void;
}) {
  // Строим массив страниц с «...»
  function getPages(): (number | "...")[] {
    if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
    const pages: (number | "...")[] = [];
    const addPage = (n: number) => pages.push(n);
    const addDots = () => {
      if (pages[pages.length - 1] !== "...") pages.push("...");
    };

    addPage(1);
    if (current > 3) addDots();
    for (let i = Math.max(2, current - 1); i <= Math.min(total - 1, current + 1); i++) {
      addPage(i);
    }
    if (current < total - 2) addDots();
    addPage(total);
    return pages;
  }

  const pages = getPages();

  return (
    <nav
      className="flex items-center justify-center gap-1 mt-12 flex-wrap"
      aria-label="Навигация по страницам блога"
    >
      {/* Предыдущая */}
      <button
        type="button"
        disabled={current === 1}
        onClick={() => onChange(current - 1)}
        className="h-10 px-4 rounded-xl border text-sm transition disabled:opacity-30 disabled:cursor-not-allowed border-cream/10 text-brandy/80 hover:text-cream hover:border-copper/30 disabled:hover:border-cream/10 disabled:hover:text-brandy/80"
        aria-label="Предыдущая страница"
      >
        &larr; Предыдущая
      </button>

      {/* Номера страниц */}
      <div className="flex items-center gap-1 mx-1">
        {pages.map((p, i) =>
          p === "..." ? (
            <span
              key={`dots-${i}`}
              className="w-10 h-10 flex items-center justify-center text-brandy/75 text-sm select-none"
            >
              &hellip;
            </span>
          ) : (
            <button
              key={p}
              type="button"
              onClick={() => onChange(p)}
              aria-current={p === current ? "page" : undefined}
              className={`w-10 h-10 rounded-xl border text-sm font-medium transition ${
                p === current
                  ? "bg-copper border-copper text-pine-tree"
                  : "border-cream/10 text-brandy/80 hover:text-cream hover:border-copper/30"
              }`}
            >
              {p}
            </button>
          ),
        )}
      </div>

      {/* Следующая */}
      <button
        type="button"
        disabled={current === total}
        onClick={() => onChange(current + 1)}
        className="h-10 px-4 rounded-xl border text-sm transition disabled:opacity-30 disabled:cursor-not-allowed border-cream/10 text-brandy/80 hover:text-cream hover:border-copper/30 disabled:hover:border-cream/10 disabled:hover:text-brandy/80"
        aria-label="Следующая страница"
      >
        Следующая &rarr;
      </button>
    </nav>
  );
}
