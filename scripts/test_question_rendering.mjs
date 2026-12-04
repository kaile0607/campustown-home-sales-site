import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { parseRows } from '../assets/js/data.js';
import { analyzeQ1toQ6 } from '../assets/js/stats.js';
import { renderQuestionSections } from '../assets/js/questions.js';
import { formatCurrency, formatCount, formatPercent, formatDays, formatMiles, shortCampusLabel } from '../assets/js/format.js';

test('shared display formatters use consistent precision without changing calculation values', () => {
  assert.equal(formatCurrency(889000), '$889,000');
  assert.equal(formatCurrency(5000000), '$5,000,000');
  assert.equal(formatCount(35442), '35,442');
  assert.equal(formatPercent(7.5510204), '7.6%');
  assert.equal(formatPercent(1.929789, 2), '1.93%');
  assert.equal(formatDays(7), '7 days');
  assert.equal(formatDays(7.5), '7.5 days');
  assert.equal(formatMiles(3), '3.0 mi');
  assert.equal(shortCampusLabel('The University of North Carolina at Chapel Hill'), 'UNC Chapel Hill');
});

test('all six question charts, answers, and results tables render independently of city filter', async () => {
  const rows = parseRows(await readFile(new URL('../data/college_town_home_sales.csv', import.meta.url), 'utf8'));
  const results = analyzeQ1toQ6(rows);
  const host = { innerHTML: '' };
  globalThis.document = { querySelector: selector => selector === '#q1-q6' ? host : null };

  renderQuestionSections(results, rows);
  const firstRender = host.innerHTML;
  assert.equal((firstRender.match(/class="card question"/g) || []).length, 6);
  assert.equal((firstRender.match(/<svg /g) || []).length, 6);
  assert.equal((firstRender.match(/<table>/g) || []).length, 6);
  for (const id of ['q1','q2','q3','q4','q5','q6']) assert.match(firstRender, new RegExp(`id="${id}"`));
  for (const title of ['Median Home Sale Price by City','Mean vs. Median Home Sale Prices','Impact of Price Filtering on City Rankings','Home Price Growth, 2024–2025','Median Days on Market by Campus','Property Tax Burden by Campus']) assert.ok(firstRender.includes(`<h4>${title}</h4>`), `expected descriptive title ${title}`);
  assert.doesNotMatch(firstRender, /<h4>Q\d chart<\/h4>/);
  assert.ok(firstRender.includes('$889,000'), 'currency is displayed in whole dollars');
  assert.ok(!firstRender.includes('$889,000.00'), 'currency omits unnecessary decimal places');
  assert.ok(firstRender.includes('32.8%'), 'percentage values use one decimal by default');
  assert.ok(firstRender.includes('1.93%'), 'property tax percentages use two decimals');
  assert.ok(firstRender.includes('Illinois Urbana-Champaign'), 'campus abbreviation is readable and full name remains present in table or tooltip');
  assert.ok(firstRender.includes('viewBox="0 0 960'), 'chart view boxes reserve margins for labels and values');
  assert.match(firstRender, /svg-value-negative/);
  for (const answer of ['Davis, CA','Athens, GA','State College, PA','University of Illinois Urbana-Champaign','University of Georgia','Purdue University']) assert.ok(firstRender.includes(answer), `expected answer ${answer}`);
  assert.ok(!firstRender.includes('could not be calculated'));

  // The renderer only accepts full-data results and rows, never the Part 1 selector value.
  globalThis.cityFilter = 'Davis, CA';
  renderQuestionSections(results, rows);
  assert.equal(host.innerHTML, firstRender);
  delete globalThis.document;
  delete globalThis.cityFilter;
});
