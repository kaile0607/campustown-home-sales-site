import { loadSales } from './data.js';
import { analyzeQ7, analyzeQ8, analyzeQ9, analyzeQ10 } from './stats.js';
import { formatCurrency, formatEnteredCurrency, formatCount, formatDays, formatMiles } from './format.js';

const MIN_PRICE = 10000, MAX_PRICE = 5000000;
const oneDecimal = new Intl.NumberFormat('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const esc = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function table(heads, body) { return `<div class="table-scroll"><table><thead><tr>${heads.map(head => `<th scope="col">${head}</th>`).join('')}</tr></thead><tbody>${body}</tbody></table></div>`; }

function hbars(data, value, format, highlight, axis) {
  const width = 960, left = 290, plot = 520, valueX = left + plot + 14, top = 12, row = 34, bottom = 50;
  const height = top + data.length * row + bottom;
  const valid = data.map(value).filter(Number.isFinite), max = Math.max(...valid, 1);
  const ticks = [0, .25, .5, .75, 1].map((fraction, index) => {
    const x = left + plot * fraction;
    return `<line x1="${x}" x2="${x}" y1="${top - 3}" y2="${height - bottom + 3}" class="chart-gridline"/><text x="${x}" y="${height - 28}" text-anchor="middle" class="svg-axis">${esc(format(max * fraction))}</text>`;
  }).join('');
  const bars = data.map((item, index) => {
    const y = top + index * row, number = value(item), hasValue = Number.isFinite(number), barWidth = hasValue ? Math.max(1, number / max * plot) : 0, winner = hasValue && highlight(item);
    const displayed = hasValue ? format(number) : 'No qualifying sales';
    return `<g class="chart-row ${winner ? 'chart-row-highlight' : ''}"><text x="${left - 14}" y="${y + 20}" text-anchor="end" class="svg-label ${winner ? 'svg-label-highlight' : ''}">${esc(item.city)}<title>${esc(item.city)}</title></text>${hasValue ? `<rect x="${left}" y="${y + 3}" width="${barWidth}" height="21" rx="5" class="svg-bar ${winner ? 'hot' : ''}"><title>${esc(item.city)}: ${esc(displayed)}</title></rect>` : ''}<text x="${valueX}" y="${y + 19}" class="svg-value ${winner ? 'svg-value-highlight' : ''} ${hasValue ? '' : 'svg-value-muted'}">${esc(displayed)}</text></g>`;
  }).join('');
  return `<div class="svg-scroll"><svg viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(axis)} by city"><g class="chart-grid">${ticks}</g>${bars}<text x="${left + plot / 2}" y="${height - 5}" text-anchor="middle" class="svg-axis chart-axis-title">${esc(axis)}</text></svg></div>`;
}

function lineChart(data, busiest, city, year) {
  const width = 840, height = 330, left = 60, right = 26, top = 48, bottom = 58;
  const plotWidth = width - left - right, plotHeight = height - top - bottom, max = Math.max(1, ...data.map(item => item.count));
  const points = data.map((item, index) => ({...item, x: left + index * plotWidth / 11, y: top + plotHeight - item.count / max * plotHeight}));
  const path = points.map((point, index) => `${index ? 'L' : 'M'}${point.x},${point.y}`).join(' ');
  const yTicks = [0, .25, .5, .75, 1].map((fraction, index) => {
    const y = top + plotHeight - fraction * plotHeight;
    return `<line x1="${left}" x2="${width - right}" y1="${y}" y2="${y}" class="chart-gridline"/><text x="${left - 10}" y="${y + 4}" text-anchor="end" class="svg-axis">${formatCount(Math.round(max * fraction))}</text>`;
  }).join('');
  const dots = points.map(point => {
    const active = busiest.includes(point.month), month = new Date(2000, point.month - 1).toLocaleString('en-US', {month:'long'});
    return `<circle cx="${point.x}" cy="${point.y}" r="${active ? 7 : 4.5}" class="month-dot ${active ? 'hot' : ''}"><title>${esc(city)}, ${year} · ${month}: ${formatCount(point.count)} sales</title></circle><text x="${point.x}" y="${height - 28}" text-anchor="middle" class="svg-label">${new Date(2000, point.month - 1).toLocaleString('en-US', {month:'short'})}</text>${active ? `<text x="${point.x}" y="${Math.max(top - 12, point.y - 13)}" text-anchor="middle" class="svg-value svg-value-highlight">${formatCount(point.count)}</text>` : ''}`;
  }).join('');
  return `<div class="svg-scroll"><svg viewBox="0 0 ${width} ${height}" role="img" aria-label="Monthly home sales for ${esc(city)} in ${year}; horizontal axis is month and vertical axis is sales count"><g class="chart-grid">${yTicks}</g><path d="${path}" fill="none" class="sales-line"/>${dots}<text x="${width / 2}" y="${height - 5}" text-anchor="middle" class="svg-axis chart-axis-title">Month of sale date</text><text x="15" y="${height / 2}" transform="rotate(-90 15 ${height / 2})" text-anchor="middle" class="svg-axis">Sales count</text></svg></div>`;
}

function histogram(distances, median) {
  if (!distances.length || median === null) return '<p class="empty-state">No qualifying sales have a reported campus distance.</p>';
  const width = 840, height = 340, left = 65, right = 28, top = 52, bottom = 70;
  const plotWidth = width - left - right, plotHeight = height - top - bottom;
  const max = Math.ceil(Math.max(...distances)), bins = Math.min(12, Math.max(5, max)), counts = Array(bins).fill(0);
  for (const distance of distances) counts[Math.min(bins - 1, Math.floor(distance / max * bins))]++;
  const peak = Math.max(...counts, 1), barWidth = plotWidth / bins, medianX = left + median / max * plotWidth;
  const grid = [0, .25, .5, .75, 1].map(fraction => {
    const y = top + plotHeight - fraction * plotHeight;
    return `<line x1="${left}" x2="${width - right}" y1="${y}" y2="${y}" class="chart-gridline"/><text x="${left - 10}" y="${y + 4}" text-anchor="end" class="svg-axis">${formatCount(Math.round(peak * fraction))}</text>`;
  }).join('');
  const bars = counts.map((count, index) => {
    const x = left + index * barWidth + 2, barHeight = count / peak * plotHeight, from = index * max / bins, to = (index + 1) * max / bins;
    return `<rect x="${x}" y="${top + plotHeight - barHeight}" width="${barWidth - 4}" height="${barHeight}" class="svg-bar"><title>${oneDecimal.format(from)}–${oneDecimal.format(to)} miles: ${formatCount(count)} sales</title></rect><text x="${left + (index + .5) * barWidth}" y="${height - 47}" text-anchor="middle" class="svg-axis">${oneDecimal.format(from)}–${oneDecimal.format(to)}</text>`;
  }).join('');
  const labelOnLeft = medianX > left + plotWidth * .68, labelX = labelOnLeft ? medianX - 8 : medianX + 8, anchor = labelOnLeft ? 'end' : 'start';
  return `<div class="svg-scroll"><svg viewBox="0 0 ${width} ${height}" role="img" aria-label="Histogram of homes by miles to campus; the median is ${formatMiles(median)}"><g class="chart-grid">${grid}</g>${bars}<line x1="${medianX}" y1="${top - 5}" x2="${medianX}" y2="${top + plotHeight}" class="median-line"><title>Median distance: ${formatMiles(median)}</title></line><text x="${labelX}" y="${top - 13}" text-anchor="${anchor}" class="svg-value svg-value-highlight">Median ${formatMiles(median)}</text><text x="${width / 2}" y="${height - 5}" text-anchor="middle" class="svg-axis chart-axis-title">Distance to campus (miles)</text><text x="15" y="${height / 2}" transform="rotate(-90 15 ${height / 2})" text-anchor="middle" class="svg-axis">Sales count</text></svg></div>`;
}

export function renderQ7(rows, beds) {
  const data = analyzeQ7(rows, beds), matched = data.filter(item => item.count), lowest = Math.min(...matched.map(item => item.median));
  const winners = matched.filter(item => item.median === lowest);
  const bedroomLabel = Number(beds) === 1 ? 'bedroom' : 'bedrooms';
  const answer = matched.length ? `At exactly ${formatCount(beds)} ${bedroomLabel}, ${winners.map(item => `<strong>${esc(item.city)}</strong>`).join(', ')} ${winners.length === 1 ? 'has' : 'tie for'} the lowest median sale price at <strong>${formatCurrency(lowest)}</strong>.` : `No sales with exactly ${formatCount(beds)} ${bedroomLabel} fall within the valid price range.`;
  return {answer, chart: hbars(data, item => item.median, formatCurrency, item => item.median === lowest, 'Median home sale price (USD)'), table: table(['City','Sales','Median sale price'], data.map(item => `<tr class="${item.count && item.median === lowest ? 'answer-row' : ''}"><td>${esc(item.city)}</td><td>${formatCount(item.count)}</td><td>${item.median === null ? 'No qualifying sales' : formatCurrency(item.median)}</td></tr>`).join(''))};
}

export function renderQ8(rows, min, max) {
  const analyzed = analyzeQ8(rows, min, max);
  if (analyzed.invalid) return {answer:'Enter a valid price range with the minimum no greater than the maximum.', chart:'<p class="empty-state">Correct the price range to see results.</p>', table:''};
  const data = analyzed.results, matches = data.filter(item => item.median !== null);
  if (!matches.length) return {answer:'No sales with both listing and contract dates match this price range.', chart:'<p class="empty-state">No eligible sales match this inclusive price range.</p>', table:table(['City','Sales used','Median days on market'], data.map(item => `<tr><td>${esc(item.city)}</td><td>0</td><td>No eligible sales</td></tr>`).join(''))};
  const shortest = Math.min(...matches.map(item => item.median)), winners = matches.filter(item => item.median === shortest);
  return {answer:`Shortest median days on market: ${winners.map(item => `<strong>${esc(item.city)}</strong>`).join(', ')} at <strong>${formatDays(shortest)}</strong>, using prices from ${formatEnteredCurrency(Math.max(min, MIN_PRICE))} to ${formatEnteredCurrency(Math.min(max, MAX_PRICE))} inclusive.`, chart:hbars(data, item => item.median, formatDays, item => item.median === shortest, 'Median time from listing to contract (days)'), table:table(['City','Sales used','Median days on market'], data.map(item => `<tr class="${item.median === shortest ? 'answer-row' : ''}"><td>${esc(item.city)}</td><td>${formatCount(item.count)}</td><td>${item.median === null ? 'No eligible sales' : formatDays(item.median)}</td></tr>`).join(''))};
}

export function renderQ9(rows, city, year) {
  const data = analyzeQ9(rows, city, year), busiestCount = Math.max(...data.map(item => item.count));
  const busiest = data.filter(item => item.count === busiestCount).map(item => item.month);
  const monthNames = busiest.map(month => new Date(2000, month - 1).toLocaleString('en-US', {month:'long'}));
  return {answer:`${monthNames.join(', ')} ${monthNames.length === 1 ? 'had' : 'tied for'} the most sales in ${String(year)} for ${esc(city)}: <strong>${formatCount(busiestCount)} sales</strong>.`, chart:lineChart(data, busiest, city, year), table:table(['Month','Sales'], data.map(item => `<tr class="${busiest.includes(item.month) ? 'answer-row' : ''}"><td>${new Date(2000, item.month - 1).toLocaleString('en-US', {month:'long'})}</td><td>${formatCount(item.count)}</td></tr>`).join(''))};
}

export function renderQ10(rows, campus, budget, beds) {
  const result = analyzeQ10(rows, campus, budget, beds);
  if (result.invalid) return {answer:'Enter a numeric maximum budget and minimum bedroom count.', chart:'<p class="empty-state">Complete the controls to see distances.</p>'};
  const distance = result.median === null ? 'No qualifying sales have a reported campus distance' : `Median distance is <strong>${formatMiles(result.median)}</strong>`;
  const bedroomLabel = Number(beds) === 1 ? 'bedroom' : 'bedrooms';
  return {answer:`<strong>${formatCount(result.count)} sales</strong> match ${esc(campus)}, a maximum budget of ${formatEnteredCurrency(Math.min(budget, MAX_PRICE))}, and at least ${formatCount(beds)} ${bedroomLabel}. ${distance} (${formatCount(result.used)} sales used for the distance median).`, chart:histogram(result.distances, result.median)};
}

const questionText = {
  q7:'For a selected number of bedrooms (exactly that number), which city has the lowest median sale price? Show every city’s median sale price and number of sales for that bedroom count.',
  q8:'For a selected price range, which city has the shortest median days on market? Show every city’s median days on market and the number of sales used.',
  q9:'For a selected city and year, how many sales were recorded in each month, January to December? Use all rows with a sale date. Identify the month with the most sales.',
  q10:'For a selected campus area, maximum budget, and minimum number of bedrooms, what is the median distance to campus (miles_to_campus), and how many sales meet the conditions?'
};
const chartTitle = {q7:'Median Home Prices by Bedroom Count',q8:'Days on Market by Sale Price Range',q9:'Monthly Home Sales',q10:'Distance to Campus for Qualifying Homes'};
const chartDescription = {q7:'Horizontal axis: city and state · Bar length and value: median sale price in US dollars.',q8:'Horizontal axis: city and state · Bar length and value: median days from listing to contract.',q9:'Horizontal axis: month from sale date · Vertical axis: number of sales.',q10:'Horizontal axis: miles to campus · Vertical axis: number of qualifying sales.'};

const section = (id, controls, output) => `<section class="card question" id="${id}"><div class="question-head"><span class="question-id">${id.toUpperCase()}</span><div><h3>${id.toUpperCase()}</h3><p class="question-text">${questionText[id]}</p></div></div><div class="interactive-controls">${controls}</div><p class="scope">${id === 'q9' ? 'All rows with a sale_date; price is not filtered.' : 'Valid prices are $10,000–$5,000,000 inclusive.'}</p><p class="answer" data-answer>${output.answer}</p><div class="question-chart"><h4>${chartTitle[id]}</h4><p class="chart-axis-note">${chartDescription[id]}</p><div data-chart>${output.chart}</div></div>${output.table || ''}</section>`;

export function mountInteractiveQuestions(rows, root = document.querySelector('#q7-q10')) {
  const cities = [...new Set(rows.map(row => `${row.city}, ${row.state}`))].sort();
  const campuses = [...new Set(rows.map(row => row.university))].sort();
  const years = [...new Set(rows.map(row => row.sale_date?.slice(0, 4)).filter(Boolean))].map(Number).sort();
  const beds = [...new Set(rows.map(row => row.beds).filter(Number.isFinite))].sort((a, b) => a - b);
  const options = values => values.map(value => `<option value="${esc(value)}">${esc(value)}</option>`).join('');
  const configs = [
    ['q7', `<label>Exact bedrooms <select data-input="beds">${options(beds)}</select></label>`, renderQ7(rows, beds[0])],
    ['q8', `<label>Minimum price <input data-input="min" type="number" min="${MIN_PRICE}" max="${MAX_PRICE}" value="${MIN_PRICE}" step="any"></label><label>Maximum price <input data-input="max" type="number" min="${MIN_PRICE}" max="${MAX_PRICE}" value="${MAX_PRICE}" step="any"></label>`, renderQ8(rows, MIN_PRICE, MAX_PRICE)],
    ['q9', `<label>City <select data-input="city">${options(cities)}</select></label><label>Sale year <select data-input="year">${options(years)}</select></label>`, renderQ9(rows, cities[0], years.at(-1))],
    ['q10', `<label>Campus area <select data-input="campus">${options(campuses)}</select></label><label>Maximum budget <input data-input="budget" type="number" min="0" value="${MAX_PRICE}" step="any"></label><label>Minimum bedrooms <select data-input="beds">${options(beds)}</select></label>`, renderQ10(rows, campuses[0], MAX_PRICE, 1)]
  ];
  root.innerHTML = configs.map(([id, controls, output]) => section(id, controls, output)).join('');
  const update = (id, output) => {
    const box = root.querySelector(`#${id}`);
    box.querySelector('[data-answer]').innerHTML = output.answer;
    box.querySelector('[data-chart]').innerHTML = output.chart;
    const oldTable = box.querySelector('table')?.closest('.table-scroll');
    if (oldTable) oldTable.remove();
    if (output.table) box.insertAdjacentHTML('beforeend', output.table);
  };
  const listen = (id, key, callback) => {
    const element = root.querySelector(`#${id}`).querySelector(`[data-input="${key}"]`);
    element.addEventListener('input', callback);
    element.addEventListener('change', callback);
  };
  const numberValue = element => String(element?.value ?? '').trim() === '' ? NaN : Number(element.value);
  listen('q7', 'beds', event => update('q7', renderQ7(rows, Number(event.target.value))));
  const updateQ8 = () => update('q8', renderQ8(rows, numberValue(root.querySelector('#q8 [data-input="min"]')), numberValue(root.querySelector('#q8 [data-input="max"]'))));
  listen('q8', 'min', updateQ8); listen('q8', 'max', updateQ8);
  const updateQ9 = () => update('q9', renderQ9(rows, root.querySelector('#q9 [data-input="city"]').value, Number(root.querySelector('#q9 [data-input="year"]').value)));
  listen('q9', 'city', updateQ9); listen('q9', 'year', updateQ9);
  const updateQ10 = () => update('q10', renderQ10(rows, root.querySelector('#q10 [data-input="campus"]').value, numberValue(root.querySelector('#q10 [data-input="budget"]')), Number(root.querySelector('#q10 [data-input="beds"]').value)));
  listen('q10', 'campus', updateQ10); listen('q10', 'budget', updateQ10); listen('q10', 'beds', updateQ10);
  if (typeof root.dispatchEvent === 'function' && typeof CustomEvent !== 'undefined') root.dispatchEvent(new CustomEvent('interactive-questions-ready', {bubbles:true}));
  return {update};
}

if (typeof document !== 'undefined' && document.querySelector('#q7-q10')) {
  loadSales().then(rows => mountInteractiveQuestions(rows)).catch(error => {
    document.querySelector('#q7-q10').innerHTML = '<p class="status error">Interactive question data could not be loaded.</p>';
    console.error(error);
  });
}
