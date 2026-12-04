import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { parseRows } from '../assets/js/data.js';
import { analyzeQ7, analyzeQ8, analyzeQ9, analyzeQ10 } from '../assets/js/stats.js';
import { renderQ7, renderQ8, renderQ9, renderQ10, mountInteractiveQuestions } from '../assets/js/interactive-questions.js';

const rows=parseRows(await readFile(new URL('../data/college_town_home_sales.csv',import.meta.url),'utf8'));
const py=JSON.parse(execFileSync('python3',['scripts/verify_q7_q10.py'],{encoding:'utf8'}));
const val=x=>x===null?null:Number(String(x).includes('/')?(()=>{const[a,b]=String(x).split('/');return Number(a)/Number(b)})():x);
const eq=(a,b)=>a===null&&b===null||a!==null&&b!==null&&Math.abs(a-val(b))<1e-7;

test('Q7-Q10 JavaScript values match the independent Python cases',()=>{
 for(const bed of [2,4,6,99]){const js=Object.fromEntries(analyzeQ7(rows,bed).map(x=>[x.city,x]));for(const[c,x]of Object.entries(py.q7[bed])){assert.equal(js[c].count,x.count,`Q7 ${bed} ${c} count`);assert.ok(eq(js[c].median,x.median),`Q7 ${bed} ${c} median`);}}
 for(const [key,x] of Object.entries(py.q8)){const[lo,hi]=key.split(':').map(Number),js=analyzeQ8(rows,lo,hi);assert.equal(js.invalid,x.invalid,`Q8 ${key} invalid`);for(const[c,y]of Object.entries(x.results)){const z=js.results.find(y=>y.city===c);assert.ok(z,`Q8 ${key} ${c}`);assert.equal(z.count,y.count);assert.ok(eq(z.median,y.median),`Q8 ${key} ${c} median`);}}
 for(const[key,x]of Object.entries(py.q9)){const[c,y]=key.split('|');assert.deepEqual(analyzeQ9(rows,c,Number(y)).map(z=>z.count),x,`Q9 ${key}`);}
 for(const[key,x]of Object.entries(py.q10)){const[u,b,bed]=key.split('|'),z=analyzeQ10(rows,u,Number(b),Number(bed));assert.equal(z.count,x.count,`Q10 ${key} count`);assert.equal(z.used,x.used,`Q10 ${key} distance count`);assert.ok(eq(z.median,x.median),`Q10 ${key} median`);}
});

test('Q7-Q10 renderers create correct chart types, answers, and empty/error states',()=>{
 const q7=renderQ7(rows,4);assert.match(q7.chart,/<svg/);assert.match(q7.answer,/lowest median sale price/);const noQ7=renderQ7(rows,99);assert.match(noQ7.table,/No qualifying sales/);assert.match(noQ7.answer,/No sales/);
 const q8=renderQ8(rows,300000,200000);assert.match(q8.answer,/valid price range/);assert.match(q8.chart,/Correct the price range/);
 const empty8=renderQ8(rows,0,1000);assert.match(empty8.answer,/No sales/);
 const q9=renderQ9(rows,'Madison, WI',2024);assert.match(q9.chart,/Monthly home sales/);assert.equal((q9.chart.match(/<circle/g)||[]).length,12);
 const q10=renderQ10(rows,'University of California, Davis',500000,3);assert.match(q10.chart,/Histogram/);assert.match(q10.answer,/maximum budget/);
});

test('visitor-facing years, price inputs, and bedroom grammar preserve their intended display',()=>{
 const q9=renderQ9(rows,'Madison, WI',2026);
 assert.match(q9.answer,/in 2026 for Madison, WI/);
 assert.doesNotMatch(q9.answer,/2,026/);
 const q8=renderQ8(rows,123456.78,345678.91);
 assert.match(q8.answer, /\$123,456\.78 to \$345,678\.91 inclusive/);
 const q10=renderQ10(rows,'Purdue University',400000.75,1);
 assert.match(q10.answer,/maximum budget of \$400,000\.75/);
 assert.match(q10.answer,/at least 1 bedroom/);
 assert.doesNotMatch(q10.answer,/1 bedrooms/);
 const q7=renderQ7(rows,1);
 assert.match(q7.answer,/exactly 1 bedroom/);
 assert.doesNotMatch(q7.answer,/1 bedrooms/);
});

test('numeric boundaries are inclusive and missing date/distance values are excluded, not zero-filled',()=>{
 const sample=[
  {city:'Edge',state:'ZZ',university:'Test U',sale_price:10000,beds:2,list_date:'2024-01-01',contract_date:'2024-01-11',sale_date:'2024-01-12',miles_to_campus:2},
  {city:'Edge',state:'ZZ',university:'Test U',sale_price:5000000,beds:2,list_date:'2024-01-01',contract_date:'2024-01-21',sale_date:'2024-02-01',miles_to_campus:null},
  {city:'Edge',state:'ZZ',university:'Test U',sale_price:9999,beds:2,list_date:'2024-01-01',contract_date:'2024-01-02',sale_date:'2024-01-03',miles_to_campus:1},
  {city:'Edge',state:'ZZ',university:'Test U',sale_price:5000001,beds:2,list_date:'2024-01-01',contract_date:'2024-01-02',sale_date:'2024-01-03',miles_to_campus:1},
  {city:'Edge',state:'ZZ',university:'Test U',sale_price:100000,beds:2,list_date:'',contract_date:'',sale_date:'',miles_to_campus:3}
 ];
 assert.equal(analyzeQ7(sample,2)[0].count,3);
 assert.equal(analyzeQ8(sample,10000,5000000).results[0].count,2);
 const q10=analyzeQ10(sample,'Test U',5000000,2);assert.equal(q10.count,3);assert.equal(q10.used,2);assert.equal(q10.median,2.5);
 assert.equal(analyzeQ9(sample,'Edge, ZZ',2024).reduce((a,x)=>a+x.count,0),4);
});

test('interactive controls update Q7-Q10 outputs without relying on global filters',()=>{
 const controls=new Map(),panels=new Map();
 for(const id of ['q7','q8','q9','q10']){
  const box={answer:'',chart:'',table:'',querySelector(selector){if(selector==='[data-answer]')return {set innerHTML(v){box.answer=v},get innerHTML(){return box.answer}};if(selector==='[data-chart]')return {set innerHTML(v){box.chart=v},get innerHTML(){return box.chart}};if(selector==='table')return null;const name=selector.match(/data-input="([^"]+)/)?.[1];if(!name)return null;const key=`${id}:${name}`;if(!controls.has(key))controls.set(key,{value:'',listeners:{},addEventListener(type,fn){this.listeners[type]=fn}});return controls.get(key)},insertAdjacentHTML(_pos,v){box.table=v}};
  panels.set(id,box);
 }
 const root={innerHTML:'',querySelector(selector){const id=selector.match(/#(q\d+)/)?.[1];return panels.get(id)}};
 mountInteractiveQuestions(rows,root);
 for(const title of ['Median Home Prices by Bedroom Count','Days on Market by Sale Price Range','Monthly Home Sales','Distance to Campus for Qualifying Homes'])assert.ok(root.innerHTML.includes(`<h4>${title}</h4>`),`expected descriptive chart title ${title}`);
 const changed=[];
 for(const id of ['q7','q8','q9','q10']){const keys=[...controls.keys()].filter(k=>k.startsWith(`${id}:`));for(const key of keys){const control=controls.get(key);const old=control.value;control.value=key.endsWith(':beds')?'4':key.endsWith(':min')?'100000':key.endsWith(':max')?'200000':key.endsWith(':year')?'2024':key.endsWith(':city')?'Madison, WI':key.endsWith(':campus')?'University of California, Davis':key.endsWith(':budget')?'400000':old;control.listeners.input?.({target:control});changed.push(key);}}
 assert.ok(changed.some(x=>x==='q7:beds'));for(const id of ['q7','q8','q9','q10']){assert.ok(panels.get(id).answer.length>20,`${id} answer updated`);assert.match(panels.get(id).chart,/<svg|empty-state/);}
});
