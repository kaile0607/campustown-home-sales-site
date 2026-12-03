import { loadSales } from './data.js';
import { createExplorationState, filterExplorationRows, updateExplorationState, cityKey } from './filters.js';
import { summarizeExploration } from './stats.js';
import { renderMedianPriceChart } from './chart.js';

const money=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0});
const integer=new Intl.NumberFormat('en-US');
const oneDecimal=new Intl.NumberFormat('en-US',{maximumFractionDigits:1,minimumFractionDigits:1});
const ids={campus:'explore-campus',city:'explore-city',year:'explore-year',bedrooms:'explore-bedrooms',minPrice:'explore-min-price',maxPrice:'explore-max-price'};
let sales=[],state=createExplorationState();
const el=id=>document.getElementById(id);
function fillSelect(id,values,allLabel){const select=el(id);for(const value of values){const option=document.createElement('option');option.value=value;option.textContent=value;select.append(option);}select.setAttribute('aria-label',select.previousElementSibling?.textContent||allLabel);}
function stateFromControls(){return {campus:el(ids.campus).value,city:el(ids.city).value,year:el(ids.year).value,bedrooms:el(ids.bedrooms).value,minPrice:el(ids.minPrice).value===''?NaN:Number(el(ids.minPrice).value),maxPrice:el(ids.maxPrice).value===''?NaN:Number(el(ids.maxPrice).value)};}
function render(){
 state=updateExplorationState(state,stateFromControls());
 const result=filterExplorationRows(sales,state),message=el('explore-message'),chart=el('chart');
 if(!result.valid){message.className='exploration-message error';message.textContent='Enter a valid price range with the minimum no greater than the maximum.';for(const id of ['sales-total','median-price','median-dom','median-distance','city-total'])el(id).textContent='—';el('dom-caption').textContent='No statistics shown for an invalid range';el('distance-caption').textContent='No statistics shown for an invalid range';chart.className='status';chart.textContent='Correct the price range to see city medians.';return;}
 const filtered=result.rows,summary=summarizeExploration(filtered);
 el('sales-total').textContent=integer.format(summary.salesCount);el('median-price').textContent=summary.priceCount?money.format(summary.medianPrice):'—';
 el('price-caption').textContent=`${integer.format(summary.priceCount)} matching sales in the inclusive valid-price range`;
 el('median-dom').textContent=summary.daysCount?`${oneDecimal.format(summary.medianDays)} days`:'—';el('dom-caption').textContent=`${integer.format(summary.daysCount)} of ${integer.format(summary.salesCount)} matching sales have both list and contract dates`;
 el('median-distance').textContent=summary.distanceCount?`${oneDecimal.format(summary.medianDistance)} mi`:'—';el('distance-caption').textContent=`${integer.format(summary.distanceCount)} of ${integer.format(summary.salesCount)} matching sales have a reported distance`;
 el('city-total').textContent=integer.format(summary.cities);
 const selectedCampus=state.campus==='all'?'all campus areas':state.campus,selectedCity=state.city==='all'?'all cities':state.city,selectedYear=state.year==='all'?'all years':state.year,selectedBeds=state.bedrooms==='all'?'any bedroom count':`${state.bedrooms} bedrooms`;
 message.className='exploration-message';message.textContent=filtered.length?`${integer.format(filtered.length)} sales match ${selectedCampus}, ${selectedCity}, ${selectedYear}, ${selectedBeds}, and prices ${money.format(result.price.min)}–${money.format(result.price.max)}.`:'No sales match these filters. Try widening your selection.';
 el('chart-subtitle').textContent=`${integer.format(summary.cities)} cities · ${integer.format(summary.campuses)} campus areas in the current selection`;
 renderMedianPriceChart(chart,filtered,'all');
}
function reset(){state=createExplorationState();el(ids.campus).value='all';el(ids.city).value='all';el(ids.year).value='all';el(ids.bedrooms).value='all';el(ids.minPrice).value=String(state.minPrice);el(ids.maxPrice).value=String(state.maxPrice);render();}
loadSales().then(rows=>{
 sales=rows;
 fillSelect(ids.campus,[...new Set(rows.map(r=>r.university))].sort(), 'Campus area');
 fillSelect(ids.city,[...new Set(rows.map(cityKey))].sort((a,b)=>a.localeCompare(b)),'City');
 fillSelect(ids.year,[...new Set(rows.map(r=>r.sale_date?.slice(0,4)).filter(Boolean))].sort(),'Sale year');
 fillSelect(ids.bedrooms,[...new Set(rows.map(r=>r.beds).filter(Number.isFinite))].sort((a,b)=>a-b),'Bedrooms');
 for(const id of Object.values(ids)){el(id).addEventListener('input',render);el(id).addEventListener('change',render);}
 el('reset-exploration').addEventListener('click',reset);render();
}).catch(error=>{el('explore-message').className='exploration-message error';el('explore-message').textContent='Housing data could not be loaded. Please reload the page.';console.error(error);});
