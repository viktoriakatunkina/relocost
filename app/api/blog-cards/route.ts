import { NextResponse } from "next/server";
import { getPublishedPostCardsOrThrow } from "@/lib/blog";

// R-42: полный список карточек блога для клиентского поиска и фильтра по
// тегам на /blog (BlogFilters). Раньше все ~2200 карточек сериализовались
// прямо в HTML страницы (~1 МБ). Теперь страница отдаёт только первую
// страницу, остальное подгружается отсюда при первом взаимодействии.
// Кешируется ISR-способом: пересборка не чаще раза в час, при ошибке БД
// остаётся предыдущая версия.
export const revalidate = 3600;

export async function GET() {
  try {
    const posts = await getPublishedPostCardsOrThrow();
    return NextResponse.json(posts, {
      headers: { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" },
    });
  } catch {
    return NextResponse.json({ error: "unavailable" }, { status: 503 });
  }
}
