import { validPriceRows, cityKey } from './filters.js';
import { daysOnMarket, median } from './stats.js';
import { formatCurrency, formatCount, formatDays, formatMiles, formatPercent } from './format.js';

const safe=value=>String(value).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));

export function summarizeMarket(rows,type,location){
 const selected=validPriceRows(rows).filter(row=>type==='city'?cityKey(row)===location:row.university===location);
 const priceValues=selected.map(row=>row.sale_price),days=selected.map(daysOnMarket).filter(Number.isFinite),distances=selected.map(row=>row.miles_to_campus).filter(Number.isFinite);
 return {location,type,sales:selected.length,medianPrice:median(priceValues),medianDays:median(days),daysCount:days.length,medianDistance:median(distances),distanceCount:distances.length};
}

export function compareMarkets(rows,type,a,b){const first=summarizeMarket(rows,type,a),second=summarizeMarket(rows,type,b);return {first,second,same:a===b,priceDifference:first.medianPrice===null||second.medianPrice===null?null:second.medianPrice-first.medianPrice,pricePercent:first.medianPrice===null||!first.medianPrice||second.medianPrice===null?null:(second.medianPrice-first.medianPrice)/first.medianPrice*100};}

function card(item){return `<article class="market-card"><h3>${safe(item.location||'No location selected')}</h3><p class="market-primary">${item.medianPrice===null?'No qualifying sales':formatCurrency(item.medianPrice)}</p><p class="market-caption">Median sale price · ${formatCount(item.sales)} valid-price sales</p><dl><div><dt>Median days on market</dt><dd>${item.medianDays===null?'Unavailable':formatDays(item.medianDays)}<small>${formatCount(item.daysCount)} sales with both dates</small></dd></div><div><dt>Median distance to campus</dt><dd>${item.medianDistance===null?'Unavailable':formatMiles(item.medianDistance)}<small>${formatCount(item.distanceCount)} sales with a reported distance</small></dd></div></dl></article>`;}

export function renderMarketComparison(root,rows,type,a,b){
 const result=compareMarkets(rows,type,a,b),max=Math.max(result.first.medianPrice||0,result.second.medianPrice||0,1);
 const bars=[result.first,result.second].map((item,index)=>`<div class="comparison-bar-row"><span>${safe(item.location)}</span><div class="comparison-bar-track"><div class="comparison-bar-fill ${index?'second':''}" style="width:${(item.medianPrice||0)/max*100}%" title="${safe(item.location)} median: ${item.medianPrice===null?'unavailable':formatCurrency(item.medianPrice)}"></div></div><strong>${item.medianPrice===null?'Unavailable':formatCurrency(item.medianPrice)}</strong></div>`).join('');
 const difference=result.priceDifference===null?'Price difference unavailable':`Price difference (second − first): <strong>${formatCurrency(result.priceDifference)}</strong>${result.pricePercent===null?'':` (${result.pricePercent>=0?'+':''}${formatPercent(result.pricePercent)})`}`;
 root.innerHTML=`<div class="comparison-cards">${card(result.first)}${card(result.second)}</div>${result.same?'<p class="empty-state">Choose two different locations to compare separate markets.</p>':''}<div class="comparison-visual" role="img" aria-label="Median valid-price sale comparison"><h3>Median sale price (USD) · valid prices $10,000–$5,000,000</h3><p class="comparison-axis-note">Bar length compares each location’s median sale price. Values appear at the right.</p>${bars}<p>${difference}</p></div>`;
 return result;
}
