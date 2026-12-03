import { validPriceRows, VALID_PRICE_MIN, VALID_PRICE_MAX } from './filters.js';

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

export function analyzeQ7(rows, beds) {
  const eligible=validPriceRows(rows).filter(r=>r.beds===beds),groups=new Map();
  for(const row of rows){const key=`${row.city}, ${row.state}`;if(!groups.has(key))groups.set(key,[]);}
  for(const row of eligible){const key=`${row.city}, ${row.state}`;groups.get(key).push(row.sale_price);}
  return [...groups].map(([city,prices])=>({city,count:prices.length,median:median(prices)}));
}
export function analyzeQ8(rows, minPrice, maxPrice) {
  if(!Number.isFinite(minPrice)||!Number.isFinite(maxPrice)||minPrice>maxPrice)return {invalid:true,results:[]};
  const low=Math.max(minPrice,VALID_PRICE_MIN),high=Math.min(maxPrice,VALID_PRICE_MAX);
  const groups=new Map();for(const row of rows){const key=`${row.city}, ${row.state}`;if(!groups.has(key))groups.set(key,[]);}
  if(low>high)return {invalid:false,results:[...groups].map(([city])=>({city,count:0,median:null}))};
  for(const row of validPriceRows(rows))if(row.sale_price>=low&&row.sale_price<=high){const d=daysOnMarket(row);if(d===null)continue;groups.get(`${row.city}, ${row.state}`).push(d);}
  return {invalid:false,results:[...groups].map(([city,days])=>({city,count:days.length,median:median(days)}))};
}
export function analyzeQ9(rows, city, year) {
  const monthly=Array(12).fill(0);
  for(const row of rows){if(`${row.city}, ${row.state}`!==city)continue;const date=dateParts(row.sale_date);if(date?.year===year)monthly[date.month-1]++;}
  return monthly.map((count,index)=>({month:index+1,count}));
}
export function analyzeQ10(rows, campus, budget, minimumBeds) {
  if(!Number.isFinite(budget)||!Number.isFinite(minimumBeds))return {invalid:true,count:0,distances:[],median:null,used:0};
  const matches=validPriceRows(rows).filter(r=>r.university===campus&&r.sale_price<=Math.min(budget,VALID_PRICE_MAX)&&r.beds>=minimumBeds);
  const distances=matches.map(r=>r.miles_to_campus).filter(Number.isFinite);
  return {invalid:false,count:matches.length,distances,median:median(distances),used:distances.length};
}

export function summarizeExploration(rows) {
  const prices=valuesOf(rows,'sale_price'),days=rows.map(daysOnMarket).filter(Number.isFinite),distances=valuesOf(rows,'miles_to_campus');
  return {salesCount:rows.length,medianPrice:median(prices),priceCount:prices.length,medianDays:median(days),daysCount:days.length,medianDistance:median(distances),distanceCount:distances.length,cities:new Set(rows.map(r=>`${r.city}, ${r.state}`)).size,campuses:new Set(rows.map(r=>r.university)).size};
}
