import { validPriceRows } from './filters.js';

export const valuesOf = (rows, field) => rows.map(row => row[field]).filter(Number.isFinite);
export function mean(values) { return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null; }
export function median(values) {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b), mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}
export const count = rows => rows.length;
export function percentChange(previous, current) { return previous === null || previous === 0 || current === null ? null : ((current - previous) / previous) * 100; }
export function dateParts(date) {
  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  const [year, month] = date.split('-').map(Number); return { year, month };
}
export function daysOnMarket(row) {
  if (!row.list_date || !row.contract_date) return null;
  const start = Date.parse(`${row.list_date}T00:00:00Z`), end = Date.parse(`${row.contract_date}T00:00:00Z`);
  return Number.isFinite(start) && Number.isFinite(end) ? (end - start) / 86_400_000 : null;
}
export function summarize(rows, field = 'sale_price') { const values = valuesOf(rows, field); return { count: values.length, mean: mean(values), median: median(values) }; }
export function cityPriceSummary(rows, { validPrices = true } = {}) {
  const data = validPrices ? validPriceRows(rows) : rows, groups = new Map();
  for (const row of data) { const key = `${row.city}, ${row.state}`; if (!groups.has(key)) groups.set(key, []); groups.get(key).push(row.sale_price); }
  return new Map([...groups].map(([key, values]) => [key, summarize(values.map(sale_price => ({ sale_price }))) ]));
}
export function tiedResults(items, valueFn, direction = 'max') {
  const values = items.map(valueFn).filter(Number.isFinite); if (!values.length) return [];
  const target = direction === 'min' ? Math.min(...values) : Math.max(...values);
  return items.filter(item => valueFn(item) === target);
}
