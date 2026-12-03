import { loadSales } from './data.js';
import { createExplorationState, distanceBounds, filterExplorationRows, updateExplorationState, resolveCityCampusSelection, cityKey, validPriceRows } from './filters.js';
import { summarizeExploration } from './stats.js';
import { renderMedianPriceChart } from './chart.js';
import { cityMapSummaries, mountCityMap } from './city-map.js';
import { bindDistanceControls } from './distance-controls.js';

const money=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0});
const integer=new Intl.NumberFormat('en-US');
const oneDecimal=new Intl.NumberFormat('en-US',{maximumFractionDigits:1,minimumFractionDigits:1});
const distanceValue=new Intl.NumberFormat('en-US',{maximumFractionDigits:10});
const ids={campus:'explore-campus',city:'explore-city',year:'explore-year',bedrooms:'explore-bedrooms',minPrice:'explore-min-price',maxPrice:'explore-max-price',garage:'explore-garage'};
let sales=[],state=createExplorationState(),bounds={min:0,max:0},mapControl=null,citySummaries=[];
const el=id=>document.getElementById(id);
function fillSelect(id,values,allLabel){const select=el(id);for(const value of values){const option=document.createElement('option');option.value=value;option.textContent=value;select.append(option);}select.setAttribute('aria-label',allLabel);}
function stateFromControls(){return {campus:el(ids.campus).value,city:el(ids.city).value,year:el(ids.year).value,bedrooms:el(ids.bedrooms).value,minPrice:el(ids.minPrice).value===''?NaN:Number(el(ids.minPrice).value),maxPrice:el(ids.maxPrice).value===''?NaN:Number(el(ids.maxPrice).value),garage:el(ids.garage).value};}
let distanceControl;
function render(){
 state=updateExplorationState(state,stateFromControls());
 const result=filterExplorationRows(sales,state),message=el('explore-message'),chart=el('chart');
 if(!result.valid){message.className='exploration-message error';message.textContent=result.reason==='distance'?'Choose a minimum distance that is no greater than the maximum.':'Enter a valid price range with the minimum no greater than the maximum.';for(const id of ['sales-total','median-price','median-dom','median-distance','city-total'])el(id).textContent='—';el('dom-caption').textContent='No statistics shown for an invalid range';el('distance-caption').textContent='No statistics shown for an invalid range';chart.className='status';chart.textContent='Correct the filter range to see city medians.';return;}
 const filtered=result.rows,summary=summarizeExploration(filtered);
 el('sales-total').textContent=integer.format(summary.salesCount);el('median-price').textContent=summary.priceCount?money.format(summary.medianPrice):'—';
 el('price-caption').textContent=`${integer.format(summary.priceCount)} matching sales in the inclusive valid-price range`;
 el('median-dom').textContent=summary.daysCount?`${oneDecimal.format(summary.medianDays)} days`:'—';el('dom-caption').textContent=`${integer.format(summary.daysCount)} of ${integer.format(summary.salesCount)} matching sales have both list and contract dates`;
 el('median-distance').textContent=summary.distanceCount?`${oneDecimal.format(summary.medianDistance)} mi`:'—';el('distance-caption').textContent=`${integer.format(summary.distanceCount)} of ${integer.format(summary.salesCount)} matching sales have a reported distance`;
 el('city-total').textContent=integer.format(summary.cities);
 const selectedCampus=state.campus==='all'?'all campus areas':state.campus,selectedCity=state.city==='all'?'all cities':state.city,selectedYear=state.year==='all'?'all years':state.year,selectedBeds=state.bedrooms==='all'?'any bedroom count':`${state.bedrooms} bedrooms`,garageText=state.garage==='any'?'any garage status':`${state.garage} garage status`;
 const distanceText=state.distanceActive?`distance ${distanceValue.format(state.distanceMin)}–${distanceValue.format(state.distanceMax)} miles`:'any campus distance';
 message.className='exploration-message';message.textContent=filtered.length?`${integer.format(filtered.length)} sales match ${selectedCampus}, ${selectedCity}, ${selectedYear}, ${selectedBeds}, ${garageText}, ${distanceText}, and prices ${money.format(result.price.min)}–${money.format(result.price.max)}.`:'No sales match these filters. Try widening your selection.';
 el('chart-subtitle').textContent=`${integer.format(summary.cities)} cities · ${integer.format(summary.campuses)} campus areas in the current selection`;
 renderMedianPriceChart(chart,filtered,'all');
}
function campusForCity(city){return citySummaries.find(x=>x.city===city)?.campus||'all';}
function selectCity(city,{fromMap=false}={}){
 el(ids.city).value=city;
 const previousCampus=state.campus;
 state=resolveCityCampusSelection(state,city,campusForCity);el(ids.campus).value=state.campus;
 mapControl?.select(city,fromMap);render();
 if(previousCampus!==state.campus&&state.campus!=='all')el('explore-message').textContent+=` Campus area updated to ${state.campus} to match ${city}.`;
}
function reset(){
 state=createExplorationState();for(const key of ['campus','city','year','bedrooms','garage'])el(ids[key]).value=state[key];
 el(ids.minPrice).value=String(state.minPrice);el(ids.maxPrice).value=String(state.maxPrice);
 distanceControl?.reset();mapControl?.select('all');render();
}
function setupDistanceControls(){
 distanceControl=bindDistanceControls({rangeMin:el('distance-range-min'),rangeMax:el('distance-range-max'),numberMin:el('distance-number-min'),numberMax:el('distance-number-max'),selection:el('distance-selection')},bounds,range=>{state=updateExplorationState(state,{distanceMin:range.min,distanceMax:range.max,distanceActive:range.active});render();});
}
loadSales().then(rows=>{
 sales=rows;bounds=distanceBounds(rows);citySummaries=cityMapSummaries(rows);
 fillSelect(ids.campus,[...new Set(rows.map(r=>r.university))].sort(),'Campus area');
 fillSelect(ids.city,[...new Set(rows.map(cityKey))].sort((a,b)=>a.localeCompare(b)),'City and state');
 fillSelect(ids.year,[...new Set(rows.map(r=>r.sale_date?.slice(0,4)).filter(Boolean))].sort(),'Sale year');
 fillSelect(ids.bedrooms,[...new Set(rows.map(r=>r.beds).filter(Number.isFinite))].sort((a,b)=>a-b),'Bedrooms');
 for(const id of Object.values(ids)){if(id===ids.garage)continue;el(id).addEventListener('input',()=>{if(id===ids.city){selectCity(el(id).value);}else if(id===ids.campus){if(el(id).value!=='all'&&state.city!=='all'&&campusForCity(state.city)!==el(id).value)selectCity('all');else render();}else render();});el(id).addEventListener('change',()=>{if(id===ids.city)selectCity(el(id).value);else if(id===ids.campus){if(el(id).value!=='all'&&state.city!=='all'&&campusForCity(state.city)!==el(id).value)selectCity('all');else render();}else render();});}
 el(ids.garage).addEventListener('change',render);
 setupDistanceControls();el('reset-exploration').addEventListener('click',reset);
 const scopedGarage=validPriceRows(rows).reduce((counts,row)=>{const key=row.has_garage===1?'yes':row.has_garage===0?'no':'unknown';counts[key]++;return counts;},{yes:0,no:0,unknown:0});el('garage-data-note').textContent=`Valid-price dataset: ${integer.format(scopedGarage.yes)} Yes · ${integer.format(scopedGarage.no)} No · ${integer.format(scopedGarage.unknown)} Unknown.`;
 if(globalThis.L){mapControl=mountCityMap(globalThis.L,el('city-map'),rows,{onSelect:city=>selectCity(city,{fromMap:true})});el('map-status').textContent=`${citySummaries.length} cities · OpenStreetMap`;setTimeout(()=>mapControl.map.invalidateSize(),100);}else{el('map-status').textContent='Map unavailable';el('city-map').innerHTML='<p class="empty-state">The map could not be loaded. Use the city dropdown instead.</p>';}
 render();
}).catch(error=>{el('explore-message').className='exploration-message error';el('explore-message').textContent='Housing data could not be loaded. Please reload the page.';console.error(error);});
