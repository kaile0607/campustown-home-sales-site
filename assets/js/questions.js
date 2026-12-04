import { loadSales } from './data.js';
import { analyzeQ1toQ6 } from './stats.js';
import { formatCurrency, formatCount, formatDays, formatPercent, shortCampusLabel } from './format.js';

const integerAxis = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
const oneDecimalAxis = new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 });
const escape = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const table = (headers, rows) => `<div class="table-scroll"><table><thead><tr>${headers.map(x => `<th scope="col">${x}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div>`;
const countTick = value => integerAxis.format(value);
const percentTick = (value, digits = 1) => formatPercent(value, digits);

export function horizontalBars(data, {label, fullLabel = label, value, format, highlight = () => false, axis = 'Value', tickFormat = formatCurrency} = {}) {
  const width = 960, left = 290, plot = 520, valueX = left + plot + 14, top = 12, row = 34;
  const bottom = 50, height = top + data.length * row + bottom;
  const max = Math.max(...data.map(value), 1);
  const tickValues = [0, .25, .5, .75, 1].map(fraction => max * fraction);
  const grid = tickValues.map((tick, index) => {
    const x = left + plot * index / (tickValues.length - 1);
    return `<line x1="${x}" x2="${x}" y1="${top - 3}" y2="${height - bottom + 3}" class="chart-gridline"/><text x="${x}" y="${height - 28}" text-anchor="middle" class="svg-axis">${escape(tickFormat(tick))}</text>`;
  }).join('');
  const bars = data.map((item, index) => {
    const y = top + index * row, raw = value(item), barWidth = Math.max(1, raw / max * plot), winner = highlight(item);
    const full = fullLabel(item);
    return `<g class="chart-row ${winner ? 'chart-row-highlight' : ''}"><text x="${left - 14}" y="${y + 20}" text-anchor="end" class="svg-label ${winner ? 'svg-label-highlight' : ''}">${escape(label(item))}<title>${escape(full)}</title></text><rect x="${left}" y="${y + 3}" width="${barWidth}" height="21" rx="5" class="svg-bar ${winner ? 'hot' : ''}"><title>${escape(full)}: ${escape(format(raw))}</title></rect><text x="${valueX}" y="${y + 19}" class="svg-value ${winner ? 'svg-value-highlight' : ''}">${escape(format(raw))}</text></g>`;
  }).join('');
  return `<div class="svg-scroll"><svg viewBox="0 0 ${width} ${height}" role="img" aria-label="${escape(axis)} horizontal bar chart"><g class="chart-grid">${grid}</g>${bars}<text x="${left + plot / 2}" y="${height - 5}" text-anchor="middle" class="svg-axis chart-axis-title">${escape(axis)}</text></svg></div>`;
}

export function groupedBars(data, winners) {
  const winnerSet = new Set(Array.isArray(winners) ? winners : [winners]);
  const width = 1000, left = 290, plot = 540, top = 15, row = 42, bottom = 52;
  const height = top + data.length * row + bottom;
  const max = Math.max(...data.flatMap(item => [item.mean, item.median]), 1);
  const ticks = [0, .25, .5, .75, 1];
  const grid = ticks.map((fraction, index) => {
    const x = left + plot * fraction;
    return `<line x1="${x}" x2="${x}" y1="${top - 5}" y2="${height - bottom + 2}" class="chart-gridline"/><text x="${x}" y="${height - 27}" text-anchor="middle" class="svg-axis">${escape(formatCurrency(max * fraction))}</text>`;
  }).join('');
  const bars = data.map((item, index) => {
    const y = top + index * row, meanWidth = item.mean / max * plot, medianWidth = item.median / max * plot, topCity = winnerSet.has(item.city);
    return `<g class="chart-row ${topCity ? 'chart-row-highlight' : ''}"><text x="${left - 14}" y="${y + 23}" text-anchor="end" class="svg-label ${topCity ? 'svg-label-highlight' : ''}">${escape(item.city)}</text><rect x="${left}" y="${y + 2}" width="${Math.max(1, meanWidth)}" height="15" rx="4" class="svg-bar mean ${topCity ? 'hot' : ''}"><title>${escape(item.city)} mean: ${formatCurrency(item.mean)}</title></rect><text x="${left + plot + 12}" y="${y + 14}" class="svg-value ${topCity ? 'svg-value-highlight' : ''}">${formatCurrency(item.mean)}</text><rect x="${left}" y="${y + 20}" width="${Math.max(1, medianWidth)}" height="15" rx="4" class="svg-bar median ${topCity ? 'hot' : ''}"><title>${escape(item.city)} median: ${formatCurrency(item.median)}</title></rect><text x="${left + plot + 12}" y="${y + 32}" class="svg-value ${topCity ? 'svg-value-highlight' : ''}">${formatCurrency(item.median)}</text></g>`;
  }).join('');
  return `<p class="legend"><span class="mean-key">Mean</span><span class="median-key">Median</span><span class="winner-key">Largest percentage gap</span></p><div class="svg-scroll"><svg viewBox="0 0 ${width} ${height}" role="img" aria-label="Mean and median home sale prices by city. Horizontal axis is sale price in US dollars."><g class="chart-grid">${grid}</g>${bars}<text x="${left + plot / 2}" y="${height - 4}" text-anchor="middle" class="svg-axis chart-axis-title">Sale price (USD)</text></svg></div>`;
}

export function rankChart(all, valid) {
  const validRanks = new Map(valid.map(item => [item.city, item.rank]));
  const data = [...all].sort((a, b) => a.rank - b.rank).map(item => ({...item, newRank: validRanks.get(item.city)}));
  const width = 960, left = 280, plot = 400, rankX = 710, top = 20, row = 27, bottom = 50;
  const height = top + data.length * row + bottom;
  const x = rank => left + ((rank - 1) / 17) * plot;
  const grid = Array.from({length: 18}, (_, index) => {
    const at = left + index / 17 * plot;
    return `<line x1="${at}" x2="${at}" y1="${top - 9}" y2="${height - bottom + 2}" class="chart-gridline"/>`;
  }).join('');
  const lines = data.map((item, index) => {
    const y = top + index * row, newX = x(item.newRank), oldX = x(item.rank), changed = item.rank !== item.newRank;
    return `<g class="chart-row ${changed ? 'chart-row-highlight' : ''}"><text x="${left - 14}" y="${y + 4}" text-anchor="end" class="svg-label ${changed ? 'svg-label-highlight' : ''}">${escape(item.city)}</text><line x1="${oldX}" y1="${y}" x2="${newX}" y2="${y}" class="rank-line ${changed ? 'changed' : ''}"><title>${escape(item.city)}: all rows rank ${item.rank}; valid-price rank ${item.newRank}</title></line><circle cx="${oldX}" cy="${y}" r="4.5" class="rank-dot all-dot"><title>All rows: rank ${item.rank}</title></circle><circle cx="${newX}" cy="${y}" r="4.5" class="rank-dot valid-dot ${changed ? 'changed-dot' : ''}"><title>Valid prices: rank ${item.newRank}</title></circle><text x="${rankX}" y="${y + 4}" class="svg-value ${changed ? 'svg-value-highlight' : ''}">${item.rank} → ${item.newRank}</text></g>`;
  }).join('');
  return `<p class="legend"><span class="all-key">All rows</span><span class="valid-key">Valid-price rows</span><span class="changed-key">Rank changed</span></p><div class="svg-scroll"><svg viewBox="0 0 ${width} ${height}" role="img" aria-label="City mean sale-price ranks, rank 1 is highest. Changed ranks are highlighted."><g class="chart-grid">${grid}</g>${lines}<text x="${left}" y="${height - 27}" text-anchor="middle" class="svg-axis">Rank 1 · Highest mean</text><text x="${left + plot}" y="${height - 27}" text-anchor="middle" class="svg-axis">Rank 18 · Lowest mean</text><text x="${left + plot / 2}" y="${height - 4}" text-anchor="middle" class="svg-axis chart-axis-title">City mean sale-price rank</text></svg></div>`;
}

export function diverging(data, biggestIncrease) {
  const max = Math.max(...data.map(item => Math.abs(item.change || 0)), 1);
  const width = 960, labelRight = 235, chartLeft = 320, mid = 565, half = 220, valueX = 810, top = 17, row = 37, bottom = 54;
  const height = top + data.length * row + bottom;
  const grid = [-1, 0, 1].map((direction, index) => {
    const x = mid + direction * half;
    return `<line x1="${x}" x2="${x}" y1="${top - 8}" y2="${height - bottom + 3}" class="chart-gridline ${direction === 0 ? 'zero-line' : ''}"/><text x="${x}" y="${height - 28}" text-anchor="middle" class="svg-axis">${direction > 0 ? '+' : ''}${percentTick(max * direction)}</text>`;
  }).join('');
  const bars = data.map((item, index) => {
    const y = top + index * row, change = item.change ?? 0, negative = change < 0, winner = item.change === biggestIncrease;
    const barWidth = Math.abs(change) / max * half, startX = negative ? mid - barWidth : mid;
    const label = shortCampusLabel(item.campus);
    return `<g class="chart-row ${winner ? 'chart-row-highlight' : ''} ${negative ? 'negative-row' : ''}"><text x="${labelRight}" y="${y + 19}" text-anchor="end" class="svg-label ${winner ? 'svg-label-highlight' : ''} ${negative ? 'svg-label-negative' : ''}">${escape(label)}<title>${escape(item.campus)}</title></text><rect x="${startX}" y="${y + 2}" width="${Math.max(2, barWidth)}" height="22" rx="4" class="svg-bar ${negative ? 'negative' : ''} ${winner ? 'hot' : ''}"><title>${escape(item.campus)}: ${formatPercent(change)}</title></rect><text x="${valueX}" y="${y + 19}" class="svg-value ${winner ? 'svg-value-highlight' : ''} ${negative ? 'svg-value-negative' : ''}">${formatPercent(change)}</text></g>`;
  }).join('');
  return `<p class="legend"><span class="winner-key">Largest increase</span><span class="negative-key">Decrease</span><span class="zero-key">Zero change</span></p><div class="svg-scroll"><svg viewBox="0 0 ${width} ${height}" role="img" aria-label="Campus median home price changes from 2024 to 2025. Bars left of zero indicate decreases; values are shown in a separate column."><g class="chart-grid">${grid}</g>${bars}<text x="${mid}" y="${height - 4}" text-anchor="middle" class="svg-axis chart-axis-title">Change in median sale price, 2024–2025 (%)</text></svg></div>`;
}

export function renderQuestionSections(results, rows) {
  const host = document.querySelector('#q1-q6');
  const q1 = [...results.q1].sort((a, b) => a.median - b.median || a.city.localeCompare(b.city));
  const maxMedian = Math.max(...q1.map(item => item.median)), q1top = q1.filter(item => item.median === maxMedian);
  const q2 = [...results.q2].sort((a, b) => a.city.localeCompare(b.city)).map(item => ({...item, gap: (item.mean - item.median) / item.median * 100}));
  const maxGap = Math.max(...q2.map(item => item.gap)), q2top = q2.filter(item => item.gap === maxGap);
  const all = results.q3.all, valid = results.q3.valid, validMap = new Map(valid.map(item => [item.city, item.rank]));
  const changes = all.map(item => ({...item, newRank: validMap.get(item.city)})).filter(item => item.rank !== item.newRank);
  const q4 = [...results.q4].sort((a, b) => a.change - b.change);
  const maxIncrease = Math.max(...q4.map(item => item.change ?? -Infinity)), largest = q4.filter(item => item.change === maxIncrease), decreases = q4.filter(item => item.change < 0);
  const q5 = [...results.q5].sort((a, b) => a.median - b.median), slow = Math.max(...q5.map(item => item.median)), fast = Math.min(...q5.map(item => item.median));
  const slowNames = q5.filter(item => item.median === slow), fastNames = q5.filter(item => item.median === fast);
  const q6 = [...results.q6].sort((a, b) => a.burden - b.burden), high = Math.max(...q6.map(item => item.burden)), low = Math.min(...q6.map(item => item.burden));
  const highNames = q6.filter(item => item.burden === high), lowNames = q6.filter(item => item.burden === low);
  const outlierRows = rows.filter(row => row.sale_price < 10000 || row.sale_price > 5000000);
  const highOutliers = outlierRows.filter(row => row.sale_price > 5000000);
  const extremeCount = city => highOutliers.filter(row => `${row.city}, ${row.state}` === city).length;
  const medianRows = city => q1.find(item => item.city === city)?.count ?? 0;
  const q2Winner = q2top.map(item => `${escape(item.city)} (${formatPercent(item.gap)})`).join(', ');
  const text = [
    `Highest median: <strong>${escape(q1top.map(item => item.city).join(', '))}</strong> at <strong>${formatCurrency(maxMedian)}</strong>. Medians use ${formatCount(medianRows(q1top[0].city))} sales in the inclusive $10,000–$5,000,000 range.`,
    `Largest mean-to-median gap: <strong>${q2Winner}</strong>. ${q2top.map(item => `${escape(item.city)} has an all-row mean of ${formatCurrency(item.mean)} and median of ${formatCurrency(item.median)}; ${formatCount(extremeCount(item.city))} sales exceed $5,000,000, which lifts the mean. Those observations remain in Q2 as required.`).join(' ')}`,
    changes.length ? `Cities changing rank: ${changes.map(item => `<strong>${escape(item.city)}</strong> moved from ${item.rank} to ${item.newRank} (${item.newRank < item.rank ? 'up' : 'down'} ${Math.abs(item.newRank - item.rank)} ${Math.abs(item.newRank - item.rank) === 1 ? 'position' : 'positions'}).`).join(' ')}` : 'No city changed rank.',
    `Largest increase: <strong>${largest.map(item => escape(item.campus)).join(', ')}</strong> at <strong>${formatPercent(maxIncrease)}</strong>. Decreases: ${decreases.map(item => `${escape(item.campus)} (${formatPercent(item.change)})`).join('; ') || 'none'}.`,
    `Slowest: <strong>${slowNames.map(item => escape(item.campus)).join(', ')}</strong> at <strong>${formatDays(slow)}</strong>. Fastest: <strong>${fastNames.map(item => escape(item.campus)).join(', ')}</strong> at <strong>${formatDays(fast)}</strong>. Only valid-price sales with both listing and contract dates are included.`,
    `Highest burden: <strong>${highNames.map(item => escape(item.campus)).join(', ')}</strong> at <strong>${formatPercent(high, 2)}</strong>. Lowest: <strong>${lowNames.map(item => escape(item.campus)).join(', ')}</strong> at <strong>${formatPercent(low, 2)}</strong>. Each campus ratio uses ${formatCount(highNames[0].count)} qualifying sales for the highest and ${formatCount(lowNames[0].count)} for the lowest.`
  ];
  const campusLabel = item => shortCampusLabel(item.campus);
  const q1Chart = horizontalBars(q1, {label: item => item.city, value: item => item.median, format: formatCurrency, highlight: item => item.median === maxMedian, axis: 'Median home sale price (USD)'});
  const q2Chart = groupedBars(q2, q2top.map(item => item.city));
  const q3Chart = rankChart(all, valid);
  const q4Chart = diverging(q4, maxIncrease);
  const q5Chart = horizontalBars(q5, {label: campusLabel, fullLabel: item => item.campus, value: item => item.median, format: formatDays, tickFormat: value => oneDecimalAxis.format(value), highlight: item => item.median === slow || item.median === fast, axis: 'Median days from listing to contract (days)'});
  const q6Chart = horizontalBars(q6, {label: campusLabel, fullLabel: item => item.campus, value: item => item.burden, format: value => formatPercent(value, 2), tickFormat: value => percentTick(value, 2), highlight: item => item.burden === high || item.burden === low, axis: 'Annual tax sum / sale-price sum (%)'});
  const questions = [
    ['Q1', 'Which city has the highest median sale price? Show the median sale price of every city.', 'Every city; valid sale prices only.', 'Median Home Sale Price by City', q1Chart],
    ['Q2', 'Using all rows (no price rule), which city’s mean sale price is furthest above its median, as a percent of the median? Show the mean and median of every city, and explain in one or two sentences what causes the largest gap. Compute the gap as (mean minus median) divided by the median.', 'Every completed sale, including implausible prices.', 'Mean vs. Median Home Sale Prices', q2Chart],
    ['Q3', 'Rank the cities by mean sale price twice: once using all rows, and once using only sales with a sale_price from $10,000 to $5,000,000, inclusive. Which cities change rank, and by how many positions? Rank 1 is the highest mean.', 'Ranks compare all rows with the inclusive valid-price subset.', 'Impact of Price Filtering on City Rankings', q3Chart],
    ['Q4', 'For each campus area, what was the percent change in median sale price from 2024 to 2025? Which campus area had the largest increase, and which campus areas had a decrease?', 'Valid-price sales with year and month derived from sale_date.', 'Home Price Growth, 2024–2025', q4Chart],
    ['Q5', 'For each campus area, what is the median days on market? Which campus area is the slowest (highest median), and which is the fastest (lowest median)?', 'Valid-price sales with both list_date and contract_date.', 'Median Days on Market by Campus', q5Chart],
    ['Q6', 'For each campus area, what is the total annual property tax as a percent of the total sale price? Add up tax_annual_amount and add up sale_price for the campus area, then divide the first sum by the second. Use rows with a valid price and a tax_annual_amount greater than 0 and less than 10% of the sale price. Which campus area has the highest tax burden, and which has the lowest?', 'Valid price; tax > $0 and tax < 10% of sale price.', 'Property Tax Burden by Campus', q6Chart]
  ];
  const row = (highlight = false, negative = false) => `<tr class="${highlight ? 'answer-row' : ''} ${negative ? 'negative-result-row' : ''}">`;
  const tables = [
    table(['City','Valid sales','Median sale price'], q1.map(item => `${row(item.median === maxMedian)}<td>${escape(item.city)}</td><td>${formatCount(item.count)}</td><td>${formatCurrency(item.median)}</td></tr>`).join('')),
    table(['City','All-row mean','All-row median','Gap'], q2.map(item => `${row(q2top.includes(item))}<td>${escape(item.city)}</td><td>${formatCurrency(item.mean)}</td><td>${formatCurrency(item.median)}</td><td>${formatPercent(item.gap)}</td></tr>`).join('')),
    table(['City','All-row mean rank','Valid-price mean rank','Change'], all.map(item => {const newRank = validMap.get(item.city), moved = newRank !== item.rank;return `${row(moved)}<td>${escape(item.city)}</td><td>${item.rank}</td><td>${newRank}</td><td>${moved ? `${newRank < item.rank ? 'Up' : 'Down'} ${Math.abs(newRank - item.rank)} positions` : 'No change'}</td></tr>`;}).join('')),
    table(['Campus area','2024 median','2025 median','Change'], q4.map(item => `${row(item.change === maxIncrease, item.change < 0)}<td>${escape(item.campus)}</td><td>${formatCurrency(item.median2024)}</td><td>${formatCurrency(item.median2025)}</td><td>${formatPercent(item.change)}</td></tr>`).join('')),
    table(['Campus area','Sales used','Median days','Result'], q5.map(item => {const result = [item.median === slow ? 'Slowest' : '', item.median === fast ? 'Fastest' : ''].filter(Boolean).join(' and ');return `${row(Boolean(result))}<td>${escape(item.campus)}</td><td>${formatCount(item.count)}</td><td>${formatDays(item.median)}</td><td>${result}</td></tr>`;}).join('')),
    table(['Campus area','Sales used','Tax total','Sale-price total','Tax burden','Result'], q6.map(item => {const result = [item.burden === high ? 'Highest' : '', item.burden === low ? 'Lowest' : ''].filter(Boolean).join(' and ');return `${row(Boolean(result))}<td>${escape(item.campus)}</td><td>${formatCount(item.count)}</td><td>${formatCurrency(item.tax)}</td><td>${formatCurrency(item.price)}</td><td>${formatPercent(item.burden, 2)}</td><td>${result}</td></tr>`;}).join(''))
  ];
  host.innerHTML = questions.map(([id, question, scope, title, chart], index) => `<section class="card question" id="${id.toLowerCase()}"><div class="question-head"><span class="question-id">${id}</span><div><h3>${id}</h3><p class="question-text">${question}</p></div></div><p class="scope">${scope}</p><p class="answer">${text[index]}</p><div class="question-chart"><h4>${title}</h4>${chart}</div>${tables[index]}</section>`).join('');
}

if (typeof document !== 'undefined' && document.querySelector('#q1-q6')) {
  loadSales().then(rows => renderQuestionSections(analyzeQ1toQ6(rows), rows)).catch(error => {
    document.querySelector('#q1-q6').innerHTML = '<p class="status error">Full-dataset question results could not be calculated. Please reload the page.</p>';
    console.error(error);
  });
}
