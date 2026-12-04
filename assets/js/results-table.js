import { cityKey } from './filters.js';
import { daysOnMarket, median } from './stats.js';

const money=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0});
const whole=new Intl.NumberFormat('en-US');
const columns=[['city','City and state','text'],['campus','Campus area','text'],['count','Matching sales','number'],['medianPrice','Median sale price','number'],['medianDays','Median days on market','number'],['medianDistance','Median distance (miles)','number']];
const safe=value=>String(value).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));

export function summarizeCityResults(rows){
 const groups=new Map();
 for(const row of rows){const key=cityKey(row);if(!groups.has(key))groups.set(key,[]);groups.get(key).push(row);}
 return [...groups].map(([city,data])=>{
  const campuses=[...new Set(data.map(row=>row.university).filter(Boolean))].sort();
  const days=data.map(daysOnMarket).filter(Number.isFinite),distances=data.map(row=>row.miles_to_campus).filter(Number.isFinite);
  return {city,campus:campuses.join(', ')||null,count:data.length,medianPrice:median(data.map(row=>row.sale_price).filter(Number.isFinite)),medianDays:median(days),daysCount:days.length,medianDistance:median(distances),distanceCount:distances.length};
 });
}

export function sortCityResults(rows,{by='city',direction='asc'}={}){
 const column=columns.some(item=>item[0]===by)?by:'city',factor=direction==='desc'?-1:1;
 return [...rows].sort((a,b)=>{
  const left=a[column],right=b[column];
  if(left===null||left===undefined)return right===null||right===undefined?a.city.localeCompare(b.city):1;
  if(right===null||right===undefined)return -1;
  const compared=typeof left==='number'&&typeof right==='number'?left-right:String(left).localeCompare(String(right),undefined,{sensitivity:'base'});
  return compared===0?a.city.localeCompare(b.city):compared*factor;
 });
}

const display=(row,key)=>key==='count'?whole.format(row.count):key==='medianPrice'?row.medianPrice===null?'Unavailable':money.format(row.medianPrice):key==='medianDays'?row.medianDays===null?'Unavailable':`${row.medianDays.toLocaleString('en-US')} days`:key==='medianDistance'?row.medianDistance===null?'Unavailable':`${row.medianDistance.toLocaleString('en-US',{maximumFractionDigits:2})} mi`:safe(row[key]??'Unavailable');
const icon=(active,direction)=>active?`<svg viewBox="0 0 20 20" aria-hidden="true"><path d="${direction==='asc'?'m5 12 5-5 5 5':'m5 8 5 5 5-5'}"/></svg>`:`<svg viewBox="0 0 20 20" aria-hidden="true"><path d="m5 8 5-5 5 5M5 12l5 5 5-5"/></svg>`;

export function createSortableResultsTable(root,{sortBy='city',direction='asc',onSort=()=>{}}={}){
 let state={by:sortBy,direction};
 root.addEventListener('click',event=>{const button=event.target.closest?.('button[data-sort]');if(!button)return;const by=button.dataset.sort;state={by,direction:state.by===by&&state.direction==='asc'?'desc':'asc'};onSort({...state});});
 function render(rows){
  const summaries=summarizeCityResults(rows);
  if(!summaries.length){root.innerHTML='<p class="empty-state">No sales match these filters, so there are no city results to show.</p>';return summaries;}
  const ordered=sortCityResults(summaries,state);
  const headers=columns.map(([key,label])=>`<th scope="col" aria-sort="${state.by===key?state.direction==='asc'?'ascending':'descending':'none'}"><button type="button" data-sort="${key}" aria-label="Sort by ${label}${state.by===key?`, ${state.direction}ending`:''}"><span>${label}</span>${icon(state.by===key,state.direction)}</button></th>`).join('');
  const body=ordered.map(row=>`<tr>${columns.map(([key,label])=>`<td data-label="${label}">${display(row,key)}${key==='medianDays'&&row.medianDays!==null?`<small>${whole.format(row.daysCount)} with both dates</small>`:''}${key==='medianDistance'&&row.medianDistance!==null?`<small>${whole.format(row.distanceCount)} reported distances</small>`:''}</td>`).join('')}</tr>`).join('');
  root.innerHTML=`<div class="results-table-wrap"><table class="city-results-table"><caption>City-level results for the current exploration filters. Price statistics include valid prices only; medians with incomplete dates or distances show their usable sample counts.</caption><thead><tr>${headers}</tr></thead><tbody>${body}</tbody></table></div>`;
  return ordered;
 }
 return {render,setSort(next){if(columns.some(item=>item[0]===next.by)&&['asc','desc'].includes(next.direction)){state={...next};}return {...state};},getSort(){return {...state};}};
}
