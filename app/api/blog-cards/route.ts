import { NextResponse } from "next/server";
import { getPublishedPostCardsOrThrow, type BlogPostCard } from "@/lib/blog";

// R-42: полный список карточек блога для клиентского поиска и фильтра по
// тегам на /blog (BlogFilters). Раньше все ~2200 карточек сериализовались
// прямо в HTML страницы (~1 МБ), теперь страница отдаёт только первую
// страницу, остальное подгружается отсюда при первом взаимодействии.
//
// force-dynamic: маршрут не должен ходить в Supabase на этапе `next build`
// (сбой БД при сборке превращал бы ISR-маршрут в некэшируемый). Кэш — в памяти
// процесса на час, плюс последняя удачная копия отдаётся, если БД недоступна.
export const dynamic = "force-dynamic";

const TTL_MS = 60 * 60 * 1000;
let memo: { at: number; rows: BlogPostCard[] } | null = null;

export async function GET() {
  const headers = { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" };
  if (memo && Date.now() - memo.at < TTL_MS) return NextResponse.json(memo.rows, { headers });
  try {
    const rows = await getPublishedPostCardsOrThrow();
    memo = { at: Date.now(), rows };
    return NextResponse.json(rows, { headers });
  } catch {
    if (memo) return NextResponse.json(memo.rows, { headers: { "Cache-Control": "no-store" } });
    return NextResponse.json({ error: "unavailable" }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
