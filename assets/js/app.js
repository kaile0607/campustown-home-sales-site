import { loadSales } from './data.js';
import { cityKey } from './filters.js';
import { median } from './stats.js';
import { renderMedianPriceChart } from './chart.js';

const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
const integer = new Intl.NumberFormat('en-US');
const citySelect = document.querySelector('#city-filter');
let sales = [];
function render() {
  const chosen = citySelect.value;
  const visible = chosen === 'all' ? sales : sales.filter(row => cityKey(row) === chosen);
  const prices = visible.filter(row => Number.isFinite(row.sale_price) && row.sale_price >= 10000 && row.sale_price <= 5000000).map(row => row.sale_price);
  document.querySelector('#sales-total').textContent = integer.format(visible.length);
  document.querySelector('#sales-caption').textContent = chosen === 'all' ? 'All completed transactions' : `All completed transactions in ${chosen}`;
  document.querySelector('#median-price').textContent = prices.length ? money.format(median(prices)) : '—';
  document.querySelector('#price-caption').textContent = `${integer.format(prices.length)} sales priced $10,000–$5,000,000`;
  const cities = new Set(visible.filter(row => Number.isFinite(row.sale_price) && row.sale_price >= 10000 && row.sale_price <= 5000000).map(cityKey));
  document.querySelector('#city-total').textContent = integer.format(cities.size);
  document.querySelector('#chart-subtitle').textContent = chosen === 'all' ? 'Compare housing markets across college communities' : `Price comparison for ${chosen} and the full dataset`;
  renderMedianPriceChart(document.querySelector('#chart'), visible, chosen);
}
loadSales().then(rows => {
  sales = rows.filter(row => row.city && row.state && Number.isFinite(row.sale_price));
  const cities = [...new Set(sales.map(cityKey))].sort((a,b) => a.localeCompare(b));
  for (const city of cities) { const option = document.createElement('option'); option.value = city; option.textContent = city; citySelect.append(option); }
  render();
}).catch(error => {
  const chart = document.querySelector('#chart'); chart.className = 'status error';
  chart.textContent = 'Housing data could not be loaded. Open this page through GitHub Pages or a local web server.'; console.error(error);
});
citySelect.addEventListener('change', render);
