// R-21 (SEO-аудит 2026-11-30): дата последнего изменения цен — по данным БД,
// а не константой в коде. Чистая функция, без обращения к Supabase.

/**
 * Самая поздняя дата updated_at среди строк цен в формате YYYY-MM-DD (UTC) или
 * null, если ни у одной строки даты нет / она не парсится.
 */
export function latestUpdateISO(
  rows: Iterable<{ updated_at?: string | null }>,
): string | null {
  let best = 0;
  for (const r of rows) {
    if (!r.updated_at) continue;
    const t = Date.parse(r.updated_at);
    if (Number.isFinite(t) && t > best) best = t;
  }
  return best > 0 ? new Date(best).toISOString().slice(0, 10) : null;
}
