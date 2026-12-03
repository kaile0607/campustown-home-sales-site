import { byCityState, validPriceRows } from './filters.js';
import { median } from './stats.js';

const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
export function renderMedianPriceChart(container, rows, selectedCity = 'all') {
  const filtered = validPriceRows(rows), groups = byCityState(filtered);
  const values = [...groups].map(([city, sales]) => ({ city, median: median(sales.map(row => row.sale_price)) })).sort((a,b) => a.median - b.median);
  if (!values.length) { container.className = 'status'; container.textContent = 'No qualifying sales match this selection.'; return; }
  const max = Math.ceil(Math.max(...values.map(x => x.median)) / 100000) * 100000 || 100000;
  const ticks = [max, max * .75, max * .5, max * .25, 0];
  container.className = 'chart'; container.setAttribute('aria-label', 'Median sale price by city');
  container.innerHTML = `<div class="axis">${ticks.map(v => `<span>${v === 0 ? '$0' : money.format(v / 1000) + 'k'}</span>`).join('')}</div><div class="plot"><div class="bar-list">${values.map(x => { const [city,state] = x.city.split(', '); return `<div class="bar-item ${selectedCity === x.city ? 'selected' : ''}" tabindex="0" title="${x.city}: ${money.format(x.median)} median"><span class="bar-value">${money.format(x.median)}</span><div class="bar" style="height:${Math.max(1,x.median/max*100)}%"></div><div class="city-label"><span>${city}</span><span>${state}</span></div></div>`; }).join('')}</div></div>`;
}
