export const VALID_PRICE_MIN = 10_000;
export const VALID_PRICE_MAX = 5_000_000;

export function validPriceRows(rows) {
  return rows.filter(row => Number.isFinite(row.sale_price) && row.sale_price >= VALID_PRICE_MIN && row.sale_price <= VALID_PRICE_MAX);
}
export const allRows = rows => rows;
export const cityKey = row => `${row.city}, ${row.state}`;
export const byCityState = rows => groupBy(rows, cityKey);
export const byUniversity = rows => groupBy(rows, row => row.university);
export function groupBy(rows, keyFn) {
  const groups = new Map();
  for (const row of rows) { const key = keyFn(row); if (!groups.has(key)) groups.set(key, []); groups.get(key).push(row); }
  return groups;
}
