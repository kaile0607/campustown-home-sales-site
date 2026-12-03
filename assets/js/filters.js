export const VALID_PRICE_MIN = 10_000;
export const VALID_PRICE_MAX = 5_000_000;
export const DEFAULT_EXPLORATION_STATE = Object.freeze({ campus:'all', city:'all', year:'all', bedrooms:'all', minPrice:VALID_PRICE_MIN, maxPrice:VALID_PRICE_MAX, distanceMin:null, distanceMax:null, distanceActive:false, garage:'any' });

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

// Normalize user-entered limits to the project's inclusive price scope.
export function normalizePriceRange(minPrice, maxPrice) {
  if (!Number.isFinite(minPrice) || !Number.isFinite(maxPrice) || minPrice > maxPrice) return { valid:false, min:null, max:null };
  const min=Math.max(minPrice,VALID_PRICE_MIN),max=Math.min(maxPrice,VALID_PRICE_MAX);
  if(min>max)return {valid:true,min:null,max:null,empty:true};
  return { valid:true,min,max,empty:false };
}

// One central AND-filter for exploration; new state keys can be added here later.
export function filterExplorationRows(rows,state=DEFAULT_EXPLORATION_STATE) {
  const price=normalizePriceRange(Number(state.minPrice),Number(state.maxPrice));
  if(!price.valid)return {valid:false,rows:[],price};
  if(price.empty)return {valid:true,rows:[],price};
  if(state.distanceActive&&(!Number.isFinite(state.distanceMin)||!Number.isFinite(state.distanceMax)||state.distanceMin>state.distanceMax))return {valid:false,reason:'distance',rows:[],price};
  const filtered=rows.filter(row=>Number.isFinite(row.sale_price)&&row.sale_price>=price.min&&row.sale_price<=price.max&&
    (state.campus==='all'||row.university===state.campus)&&
    (state.city==='all'||cityKey(row)===state.city)&&
    (state.year==='all'||row.sale_date?.slice(0,4)===String(state.year))&&
    (state.bedrooms==='all'||row.beds===Number(state.bedrooms))&&
    (!state.distanceActive||(Number.isFinite(row.miles_to_campus)&&row.miles_to_campus>=state.distanceMin&&row.miles_to_campus<=state.distanceMax))&&
    (state.garage==='any'||(state.garage==='yes'&&row.has_garage===1)||(state.garage==='no'&&row.has_garage===0)||(state.garage==='unknown'&&row.has_garage!==0&&row.has_garage!==1)));
  return {valid:true,rows:filtered,price};
}

export function createExplorationState() { return { ...DEFAULT_EXPLORATION_STATE }; }
export function updateExplorationState(state, patch) { return { ...state, ...patch }; }
export function distanceBounds(rows){const vals=rows.map(r=>r.miles_to_campus).filter(Number.isFinite);return vals.length?{min:Math.min(...vals),max:Math.max(...vals)}:{min:0,max:0};}
export function resolveCityCampusSelection(state,city,campusForCity){const campus=city!=='all'&&state.campus!=='all'&&campusForCity(city)!==state.campus?campusForCity(city):state.campus;return {...state,city,campus:campus||'all'};}
