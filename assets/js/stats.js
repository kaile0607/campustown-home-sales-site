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

export function analyzeQ1toQ6(rows) {
  const valid = validPriceRows(rows);
  const cityGroups = new Map();
  for (const row of rows) { const key = `${row.city}, ${row.state}`; if (!cityGroups.has(key)) cityGroups.set(key, []); cityGroups.get(key).push(row); }
  const campusGroups = new Map();
  for (const row of rows) { if (!campusGroups.has(row.university)) campusGroups.set(row.university, []); campusGroups.get(row.university).push(row); }
  const summarizePrices = data => ({ count:data.length, mean:mean(valuesOf(data,'sale_price')), median:median(valuesOf(data,'sale_price')) });
  const cityValid = [...cityGroups].map(([city,data])=>({city,...summarizePrices(valid.filter(r=>`${r.city}, ${r.state}`===city))}));
  const cityAll = [...cityGroups].map(([city,data])=>({city,...summarizePrices(data)}));
  const priceRank = list => [...list].sort((a,b)=>b.mean-a.mean||a.city.localeCompare(b.city)).map((x,i)=>({...x,rank:i+1}));
  const allRanks=priceRank(cityAll), validRanks=priceRank(cityValid);
  const years=campus=>Object.fromEntries([2024,2025].map(year=>[year,median(valid.filter(r=>r.university===campus&&dateParts(r.sale_date)?.year===year).map(r=>r.sale_price))]));
  const q4=[...campusGroups.keys()].map(campus=>{const y=years(campus);return {campus,median2024:y[2024],median2025:y[2025],change:percentChange(y[2024],y[2025])};});
  const q5=[...campusGroups].map(([campus,data])=>{const days=valid.filter(r=>r.university===campus).map(daysOnMarket).filter(Number.isFinite);return {campus,median:median(days),count:days.length};});
  const q6=[...campusGroups].map(([campus])=>{const data=valid.filter(r=>r.university===campus&&Number.isFinite(r.tax_annual_amount)&&r.tax_annual_amount>0&&r.tax_annual_amount<r.sale_price*.1);const tax=data.reduce((s,r)=>s+r.tax_annual_amount,0),price=data.reduce((s,r)=>s+r.sale_price,0);return {campus,tax,price,count:data.length,burden:price?tax/price*100:null};});
  return {q1:cityValid.map(x=>({...x,median:x.median})),q2:cityAll,q3:{all:allRanks,valid:validRanks},q4,q5,q6};
}
