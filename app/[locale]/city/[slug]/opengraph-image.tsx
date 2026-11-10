import { ImageResponse } from "next/og";
import { supabase } from "@/lib/supabase";
import { monthlyBudgetFrom } from "@/lib/city-budget";

export const runtime = "nodejs";
export const alt = "Relocost — стоимость жизни в городе";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// OG-картинки рендерятся по запросу краулеров, не при сборке.
//
// 2026-11-10 (memory-leak расследование): раньше здесь дополнительно
// рисовался фон — фото города (city.image_url / unsplash_url) через
// <img src=...> внутри ImageResponse. Это НЕ next/image и isR2Src/
// isUnsplashSrc-гварды туда не распространяются — ImageResponse рендерит
// через vendored satori (next/dist/compiled/@vercel/og), у которого
// внутренний загрузчик картинок (функция, которая резолвит <img src>)
// качает URL через обычный fetch() БЕЗ таймаута и кеширует результат
// (base64 всей картинки) в module-level Map(), общем для всего процесса
// next start и никогда не очищаемом (ke = LRU(500), но Mt — реально
// безлимитный Map, который проверяется первым и никогда не инвалидируется).
// На каждый уникальный URL города — это сотни КБ-единицы МБ навечно в
// памяти процесса, плюс сам fetch к R2/Unsplash с этого VPS подвисает
// (см. комментарии в lib/photo.ts про ~3 КБ/с до R2 и ConnectTimeout к
// images.unsplash.com) — тот же класс бага, что уже фиксили для next/image,
// только в отдельном, не прикрытом гвардом коде пути. Фон убран, используем
// тот же градиент, что у country/blog/compare OG-картинок (там его и не
// было с самого начала) — это полностью исключает любой сетевой fetch
// внутри генерации OG-картинки города.
export const dynamicParams = true;
export async function generateStaticParams() {
  return [];
}

export default async function OG({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { data: city } = await supabase
    .from("cities")
    .select("id, name_ru, country_ru, flag_emoji")
    .eq("slug", slug)
    .maybeSingle();

  const name = city?.name_ru ?? "Город";
  const country = city?.country_ru ?? "";
  const flag = city?.flag_emoji ?? "";

  // Минимальный бюджет из цен города — ключевая цифра для шеринга.
  let monthlyFrom = 0;
  if (city?.id) {
    const { data: priceRows } = await supabase
      .from("prices")
      .select("item_name_ru, price_min")
      .eq("city_id", city.id)
      .in("category", ["rent", "food", "transport", "utilities"]);
    const { monthly_from } = monthlyBudgetFrom(priceRows ?? []);
    monthlyFrom = monthly_from;
  }

  const budgetStr = monthlyFrom > 0
    ? `от ${new Intl.NumberFormat("ru-RU").format(monthlyFrom)} ₽/мес`
    : null;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background:
            "linear-gradient(135deg, #33432B 0%, #202808 55%, #5A3D2A 100%)",
          padding: "72px",
          fontFamily: "Georgia, serif",
          color: "#F5F0E8",
        }}
      >
        {/* Верхняя строка: лого + страна */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <span
            style={{
              color: "#E89B6E",
              fontSize: 22,
              letterSpacing: 5,
              textTransform: "uppercase",
              fontFamily: "system-ui, sans-serif",
              fontWeight: 600,
            }}
          >
            Relocost
          </span>
          <span
            style={{
              fontSize: 28,
              color: "#E6CFA8",
              fontFamily: "system-ui, sans-serif",
            }}
          >
            {country}
          </span>
        </div>

        {/* Центральный блок: флаг + название + бюджет */}
        <div
          style={{
            display: "flex",
            alignItems: "flex-end",
            gap: 36,
          }}
        >
          {flag ? (
            <span style={{ fontSize: 140, lineHeight: 1 }}>{flag}</span>
          ) : null}
          <div style={{ display: "flex", flexDirection: "column", gap: 0 }}>
            <span
              style={{
                color: "#E6CFA8",
                fontSize: 26,
                marginBottom: 8,
                fontFamily: "system-ui, sans-serif",
              }}
            >
              Стоимость жизни в
            </span>
            <span style={{ fontSize: 96, lineHeight: 1 }}>{name}</span>
            {budgetStr ? (
              <span
                style={{
                  fontSize: 52,
                  color: "#E89B6E",
                  fontFamily: "system-ui, sans-serif",
                  fontWeight: 700,
                  marginTop: 16,
                  letterSpacing: -1,
                }}
              >
                {budgetStr}
              </span>
            ) : null}
          </div>
        </div>

        {/* Нижняя строка: подпись */}
        <div
          style={{
            color: "#E6CFA8",
            fontSize: 22,
            fontFamily: "system-ui, sans-serif",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <span>Калькулятор · виза · лучшие места · отзывы переехавших</span>
          <span style={{ color: "#E89B6E", fontSize: 20 }}>relocost.ru</span>
        </div>
      </div>
    ),
    size,
  );
}
