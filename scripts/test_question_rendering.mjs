import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { parseRows } from '../assets/js/data.js';
import { analyzeQ1toQ6 } from '../assets/js/stats.js';
import { renderQuestionSections } from '../assets/js/questions.js';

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
  for (const answer of ['Davis, CA','Athens, GA','State College, PA','University of Illinois Urbana-Champaign','University of Georgia','Purdue University']) assert.ok(firstRender.includes(answer), `expected answer ${answer}`);
  assert.ok(!firstRender.includes('could not be calculated'));

  // The renderer only accepts full-data results and rows, never the Part 1 selector value.
  globalThis.cityFilter = 'Davis, CA';
  renderQuestionSections(results, rows);
  assert.equal(host.innerHTML, firstRender);
  delete globalThis.document;
  delete globalThis.cityFilter;
});
