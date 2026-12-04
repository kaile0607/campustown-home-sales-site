import { loadSales } from './data.js';
import { createExplorationState, distanceBounds, filterExplorationRows, updateExplorationState, resolveCityCampusSelection, cityKey, validPriceRows } from './filters.js';
import { summarizeExploration } from './stats.js';
import { renderMedianPriceChart } from './chart.js';
import { cityMapSummaries, mountCityMap } from './city-map.js';
import { bindDistanceControls } from './distance-controls.js';
import { renderMarketComparison } from './comparison.js';
import { createSortableResultsTable } from './results-table.js';
import { applyQuestionSettings, parseShareableState, replaceShareableUrl } from './shareable-state.js';
import { formatCurrency, formatCount, formatNumber1 } from './format.js';
import { currentTheme, initTheme } from './theme.js';

const ids={campus:'explore-campus',city:'explore-city',year:'explore-year',bedrooms:'explore-bedrooms',minPrice:'explore-min-price',maxPrice:'explore-max-price',garage:'explore-garage'};
let sales=[],state=createExplorationState(),bounds={min:0,max:0},mapControl=null,citySummaries=[],shareSettings=null,shareReady=false,questionSettingsApplied=false,restoringQuestions=false;
let distanceControl,resultsTable,comparisonType='city',comparison={type:'city',a:'',b:''},sortState={by:'city',direction:'asc'},lastFiltered=[];
const el=id=>document.getElementById(id);
initTheme();
document.addEventListener('themechange',event=>{
 mapControl?.setTheme(event.detail.theme);
 if(mapControl)el('map-status').textContent=`${citySummaries.length} cities · ${event.detail.theme==='dark'?'Dark map':'OpenStreetMap'}`;
});

function updateOverviewSummary(rows){
 el('overview-total-sales').textContent=formatCount(rows.length);
 el('overview-valid-sales').textContent=formatCount(validPriceRows(rows).length);
 el('overview-city-count').textContent=formatCount(new Set(rows.map(cityKey)).size);
 el('overview-campus-count').textContent=formatCount(new Set(rows.map(row=>row.university).filter(Boolean)).size);
}

function fillSelect(id,values,allLabel){const select=el(id);for(const value of values){const option=document.createElement('option');option.value=value;option.textContent=value;select.append(option);}select.setAttribute('aria-label',allLabel);}
function stateFromControls(){return {campus:el(ids.campus).value,city:el(ids.city).value,year:el(ids.year).value,bedrooms:el(ids.bedrooms).value,minPrice:el(ids.minPrice).value===''?NaN:Number(el(ids.minPrice).value),maxPrice:el(ids.maxPrice).value===''?NaN:Number(el(ids.maxPrice).value),garage:el(ids.garage).value};}
function questionControlsReady(){return ['#q7 [data-input="beds"]','#q8 [data-input="min"]','#q8 [data-input="max"]','#q9 [data-input="city"]','#q9 [data-input="year"]','#q10 [data-input="campus"]','#q10 [data-input="budget"]','#q10 [data-input="beds"]'].every(selector=>document.querySelector(selector));}
function questionSettingsFromControls(){
 if(!questionSettingsApplied||!questionControlsReady())return shareSettings?.questions||{};
 const value=(selector)=>document.querySelector(selector).value,number=selector=>value(selector).trim()===''?NaN:Number(value(selector));
 return {q7Beds:value('#q7 [data-input="beds"]'),q8Min:number('#q8 [data-input="min"]'),q8Max:number('#q8 [data-input="max"]'),q9City:value('#q9 [data-input="city"]'),q9Year:value('#q9 [data-input="year"]'),q10Campus:value('#q10 [data-input="campus"]'),q10Budget:number('#q10 [data-input="budget"]'),q10Beds:value('#q10 [data-input="beds"]')};
}
function shareableState(){
 return {exploration:{...state,minPrice:Number(el(ids.minPrice).value),maxPrice:Number(el(ids.maxPrice).value),distanceMin:state.distanceActive?state.distanceMin:bounds.min,distanceMax:state.distanceActive?state.distanceMax:bounds.max},questions:questionSettingsFromControls(),comparison,sort:sortState};
}
function syncShareableUrl(){if(shareReady)replaceShareableUrl(shareableState());}
function applyPendingQuestionSettings(){if(!shareSettings||questionSettingsApplied||!questionControlsReady())return false;restoringQuestions=true;applyQuestionSettings(document,shareSettings.questions);restoringQuestions=false;questionSettingsApplied=true;syncShareableUrl();return true;}
document.addEventListener('interactive-questions-ready',applyPendingQuestionSettings);
document.addEventListener('input',event=>{if(!restoringQuestions&&event.target.closest?.('#q7-q10'))syncShareableUrl();});
document.addEventListener('change',event=>{if(!restoringQuestions&&event.target.closest?.('#q7-q10'))syncShareableUrl();});
const questionRoot=el('q7-q10');if(questionRoot&&typeof MutationObserver!=='undefined'){const observer=new MutationObserver(()=>{if(applyPendingQuestionSettings())observer.disconnect();});observer.observe(questionRoot,{childList:true,subtree:true});}

function render(){
 state=updateExplorationState(state,stateFromControls());
 const result=filterExplorationRows(sales,state),message=el('explore-message'),chart=el('chart');
 if(!result.valid){message.className='exploration-message error';message.textContent=result.reason==='distance'?'Choose a minimum distance that is no greater than the maximum.':'Enter a valid price range with the minimum no greater than the maximum.';for(const id of ['sales-total','median-price','median-dom','median-distance','city-total'])el(id).textContent='—';el('dom-caption').textContent='No statistics shown for an invalid range';el('distance-caption').textContent='No statistics shown for an invalid range';chart.className='status';chart.textContent='Correct the filter range to see city medians.';lastFiltered=[];resultsTable?.render([]);syncShareableUrl();return;}
 const filtered=result.rows,summary=summarizeExploration(filtered);lastFiltered=filtered;
 el('sales-total').textContent=formatCount(summary.salesCount);el('median-price').textContent=summary.priceCount?formatCurrency(summary.medianPrice):'—';
 el('price-caption').textContent=`${formatCount(summary.priceCount)} matching sales in the inclusive valid-price range`;
 el('median-dom').textContent=summary.daysCount?`${formatNumber1(summary.medianDays)} days`:'—';el('dom-caption').textContent=`${formatCount(summary.daysCount)} of ${formatCount(summary.salesCount)} matching sales have both list and contract dates`;
 el('median-distance').textContent=summary.distanceCount?`${formatNumber1(summary.medianDistance)} mi`:'—';el('distance-caption').textContent=`${formatCount(summary.distanceCount)} of ${formatCount(summary.salesCount)} matching sales have a reported distance`;
 el('city-total').textContent=formatCount(summary.cities);
 const selectedCampus=state.campus==='all'?'all campus areas':state.campus,selectedCity=state.city==='all'?'all cities':state.city,selectedYear=state.year==='all'?'all years':state.year,selectedBeds=state.bedrooms==='all'?'any bedroom count':`${state.bedrooms} ${Number(state.bedrooms)===1?'bedroom':'bedrooms'}`,garageText=state.garage==='any'?'any garage status':`${state.garage} garage status`;
 const distanceText=state.distanceActive?`distance ${formatNumber1(state.distanceMin)}–${formatNumber1(state.distanceMax)} miles`:'any campus distance';
 message.className='exploration-message';message.textContent=filtered.length?`${formatCount(filtered.length)} sales match ${selectedCampus}, ${selectedCity}, ${selectedYear}, ${selectedBeds}, ${garageText}, ${distanceText}, and prices ${formatCurrency(result.price.min)}–${formatCurrency(result.price.max)}.`:'No sales match these filters. Try widening your selection.';
 el('chart-subtitle').textContent=`${formatCount(summary.cities)} cities · ${formatCount(summary.campuses)} campus areas in the current selection`;
 renderMedianPriceChart(chart,filtered,'all');resultsTable?.render(filtered);syncShareableUrl();
}

function campusForCity(city){return citySummaries.find(x=>x.city===city)?.campus||'all';}
function selectCity(city,{fromMap=false}={}){el(ids.city).value=city;const previousCampus=state.campus;state=resolveCityCampusSelection(state,city,campusForCity);el(ids.campus).value=state.campus;mapControl?.select(city,fromMap);render();if(previousCampus!==state.campus&&state.campus!=='all')el('explore-message').textContent+=` Campus area updated to ${state.campus} to match ${city}.`;}
function setComparisonOptions(type,selectedA='',selectedB=''){
 const values=type==='city'?[...new Set(sales.map(cityKey))].sort((a,b)=>a.localeCompare(b)):[...new Set(sales.map(row=>row.university))].sort();
 for(const [id,preferred]of [['compare-a',selectedA],['compare-b',selectedB]]){const select=el(id);select.replaceChildren();for(const value of values){const option=document.createElement('option');option.value=value;option.textContent=value;select.append(option);}const fallback=id==='compare-a'?values[0]:values.find(value=>value!==values[0])||values[0];select.value=values.includes(preferred)?preferred:(fallback||'');}
 comparisonType=type;comparison={type,a:el('compare-a').value,b:el('compare-b').value};
}
function updateComparison(){comparison={type:comparisonType,a:el('compare-a').value,b:el('compare-b').value};renderMarketComparison(el('comparison-results'),sales,comparison.type,comparison.a,comparison.b);syncShareableUrl();}
function reset(){state=createExplorationState();for(const key of ['campus','city','year','bedrooms','garage'])el(ids[key]).value=state[key];el(ids.minPrice).value=String(state.minPrice);el(ids.maxPrice).value=String(state.maxPrice);distanceControl?.reset();mapControl?.select('all');render();}
function setupDistanceControls(){distanceControl=bindDistanceControls({rangeMin:el('distance-range-min'),rangeMax:el('distance-range-max'),numberMin:el('distance-number-min'),numberMax:el('distance-number-max'),selection:el('distance-selection')},bounds,range=>{state=updateExplorationState(state,{distanceMin:range.min,distanceMax:range.max,distanceActive:range.active});render();});}
function copyShareableLink(){
 syncShareableUrl();const feedback=el('share-feedback'),value=location.href;
 const success=()=>{feedback.textContent='Shareable link copied.';};
 const fallback=()=>{const input=document.createElement('textarea');input.value=value;input.setAttribute('readonly','');input.style.position='fixed';input.style.opacity='0';document.body.append(input);input.select();const copied=document.execCommand?.('copy');input.remove();copied?success():feedback.textContent='Copy is unavailable here. Select and copy the address bar URL.';};
 if(navigator.clipboard?.writeText){navigator.clipboard.writeText(value).then(success).catch(fallback);return;}
 fallback();
}

loadSales().then(rows=>{
 sales=rows;bounds=distanceBounds(rows);citySummaries=cityMapSummaries(rows);
 updateOverviewSummary(rows);
 const campuses=[...new Set(rows.map(row=>row.university))].sort(),cities=[...new Set(rows.map(cityKey))].sort((a,b)=>a.localeCompare(b)),years=[...new Set(rows.map(row=>row.sale_date?.slice(0,4)).filter(Boolean))].sort(),bedrooms=[...new Set(rows.map(row=>row.beds).filter(Number.isFinite))].sort((a,b)=>a-b);
 const qDefaults={q7Beds:String(bedrooms[0]??''),q8Min:10000,q8Max:5000000,q9City:cities[0]??'',q9Year:years.at(-1)??'',q10Campus:campuses[0]??'',q10Budget:5000000,q10Beds:'1'};
 shareSettings=parseShareableState(location.search,{campuses,cities,years,bedrooms,distanceBounds:bounds,questionDefaults:qDefaults});
 fillSelect(ids.campus,campuses,'Campus area');fillSelect(ids.city,cities,'City and state');fillSelect(ids.year,years,'Sale year');fillSelect(ids.bedrooms,bedrooms,'Bedrooms');
 state=updateExplorationState(createExplorationState(),shareSettings.exploration);
 for(const key of ['campus','city','year','bedrooms','garage'])el(ids[key]).value=state[key];el(ids.minPrice).value=String(state.minPrice);el(ids.maxPrice).value=String(state.maxPrice);
 setupDistanceControls();distanceControl.restore(shareSettings.exploration.distanceMin,shareSettings.exploration.distanceMax,shareSettings.exploration.distanceActive);
 sortState={...shareSettings.sort};resultsTable=createSortableResultsTable(el('exploration-results'),{sortBy:sortState.by,direction:sortState.direction,onSort:next=>{sortState=next;resultsTable.render(lastFiltered);syncShareableUrl();}});
 el('compare-type').value=shareSettings.comparison.type;setComparisonOptions(shareSettings.comparison.type,shareSettings.comparison.a,shareSettings.comparison.b);
 el('compare-type').addEventListener('change',()=>{const type=el('compare-type').value;setComparisonOptions(type);updateComparison();});el('compare-a').addEventListener('change',updateComparison);el('compare-b').addEventListener('change',updateComparison);updateComparison();
 for(const id of Object.values(ids)){if(id===ids.garage)continue;el(id).addEventListener('input',()=>{if(id===ids.city)selectCity(el(id).value);else if(id===ids.campus){if(el(id).value!=='all'&&state.city!=='all'&&campusForCity(state.city)!==el(id).value)selectCity('all');else render();}else render();});el(id).addEventListener('change',()=>{if(id===ids.city)selectCity(el(id).value);else if(id===ids.campus){if(el(id).value!=='all'&&state.city!=='all'&&campusForCity(state.city)!==el(id).value)selectCity('all');else render();}else render();});}
 el(ids.garage).addEventListener('change',render);el('reset-exploration').addEventListener('click',reset);el('copy-share-link').addEventListener('click',copyShareableLink);
 const scopedGarage=validPriceRows(rows).reduce((counts,row)=>{const key=row.has_garage===1?'yes':row.has_garage===0?'no':'unknown';counts[key]++;return counts;},{yes:0,no:0,unknown:0});el('garage-data-note').textContent=`Valid-price dataset: ${formatCount(scopedGarage.yes)} Yes · ${formatCount(scopedGarage.no)} No · ${formatCount(scopedGarage.unknown)} Unknown.`;
 if(globalThis.L){mapControl=mountCityMap(globalThis.L,el('city-map'),rows,{selectedCity:state.city,theme:currentTheme(),onSelect:city=>selectCity(city,{fromMap:true})});el('map-status').textContent=`${citySummaries.length} cities · ${currentTheme()==='dark'?'Dark map':'OpenStreetMap'}`;setTimeout(()=>mapControl.map.invalidateSize(),100);}else{el('map-status').textContent='Map unavailable';el('city-map').innerHTML='<p class="empty-state">The map could not be loaded. Use the city dropdown instead.</p>';}
 shareReady=true;render();applyPendingQuestionSettings();
}).catch(error=>{el('explore-message').className='exploration-message error';el('explore-message').textContent='Housing data could not be loaded. Please reload the page.';console.error(error);});
