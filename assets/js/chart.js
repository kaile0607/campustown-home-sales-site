import { byCityState, validPriceRows } from './filters.js';
import { median } from './stats.js';
import { formatCurrency } from './format.js';

const safe = value => String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));

export function renderMedianPriceChart(container, rows, selectedCity = 'all') {
  const groups = byCityState(validPriceRows(rows));
  const values = [...groups].map(([city, sales]) => ({city, median:median(sales.map(row => row.sale_price))})).sort((a, b) => b.median - a.median || a.city.localeCompare(b.city));
  if (!values.length) {
    container.className = 'status';
    container.textContent = 'No qualifying sales match this selection.';
    return;
  }
  const width = 920, left = 245, plot = 530, valueX = left + plot + 12, top = 16, row = 31, bottom = 52;
  const height = top + values.length * row + bottom, max = Math.max(...values.map(item => item.median), 1);
  const winner = values[0].median;
  const grid = [0, .25, .5, .75, 1].map((fraction, index) => {
    const x = left + plot * fraction;
    return `<line x1="${x}" x2="${x}" y1="${top - 5}" y2="${height - bottom + 2}" class="chart-gridline"/><text x="${x}" y="${height - 28}" text-anchor="middle" class="svg-axis">${formatCurrency(max * fraction)}</text>`;
  }).join('');
  const bars = values.map((item, index) => {
    const y = top + index * row, barWidth = item.median / max * plot, selected = selectedCity === item.city, topCity = item.median === winner;
    return `<g class="chart-row ${selected || topCity ? 'chart-row-highlight' : ''}"><text x="${left - 13}" y="${y + 19}" text-anchor="end" class="svg-label ${selected || topCity ? 'svg-label-highlight' : ''}">${safe(item.city)}<title>${safe(item.city)}</title></text><rect x="${left}" y="${y + 2}" width="${barWidth}" height="20" rx="5" class="svg-bar ${selected ? 'selected' : ''} ${topCity ? 'hot' : ''}"><title>${safe(item.city)}: ${formatCurrency(item.median)} median</title></rect><text x="${valueX}" y="${y + 18}" class="svg-value ${selected || topCity ? 'svg-value-highlight' : ''}">${formatCurrency(item.median)}</text></g>`;
  }).join('');
  container.className = 'exploration-svg-scroll';
  container.setAttribute('role', 'img');
  container.setAttribute('aria-label', 'Median valid-price home sale price by city and state. Horizontal axis is sale price in US dollars; highest median appears first.');
  container.innerHTML = `<div class="svg-scroll exploration-svg-scroll-inner"><svg viewBox="0 0 ${width} ${height}" role="presentation"><g class="chart-grid">${grid}</g>${bars}<text x="${left + plot / 2}" y="${height - 5}" text-anchor="middle" class="svg-axis chart-axis-title">Median sale price (USD)</text></svg></div>`;
}
