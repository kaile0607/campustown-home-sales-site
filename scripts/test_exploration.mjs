import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { parseRows } from '../assets/js/data.js';
import { createExplorationState, updateExplorationState, filterExplorationRows, normalizePriceRange } from '../assets/js/filters.js';
import { summarizeExploration } from '../assets/js/stats.js';
import { renderMedianPriceChart } from '../assets/js/chart.js';

const rows=parseRows(await readFile(new URL('../data/college_town_home_sales.csv',import.meta.url),'utf8'));
const reference=JSON.parse(execFileSync('python3',['scripts/verify_exploration.py'],{encoding:'utf8'}));
const number=v=>v===null?null:Number(v);

test('each global filter and combined AND filters match independent Python references',()=>{
 const states={
  default:{},campus_only:{campus:'University of Florida'},city_only:{city:'Davis, CA'},year_only:{year:'2024'},bedrooms_only:{bedrooms:'3'},price_only:{minPrice:100000,maxPrice:300000},
  combined:{campus:'University of Florida',city:'Gainesville, FL',year:'2024',bedrooms:'3',minPrice:100000,maxPrice:500000},mismatch_empty:{campus:'University of Florida',city:'Davis, CA'},boundary_scope:{minPrice:0,maxPrice:6000000},outside_scope_empty:{minPrice:0,maxPrice:9999},invalid_range:{minPrice:500000,maxPrice:100000}
 };
 for(const [name,patch] of Object.entries(states)){
  const state=updateExplorationState(createExplorationState(),patch),filtered=filterExplorationRows(rows,state),expected=reference[name];
  assert.equal(filtered.valid,expected.valid,`${name} valid`);
  if(!filtered.valid)continue;
  const summary=summarizeExploration(filtered.rows);
  for(const key of ['salesCount','priceCount','daysCount','distanceCount','cities','campuses'])assert.equal(summary[key],expected[{salesCount:'count'}[key]||key],`${name} ${key}`);
  for(const[key,ref]of [['medianPrice','medianPrice'],['medianDays','medianDays'],['medianDistance','medianDistance']]){const want=number(expected[ref]);assert.ok(summary[key]===null&&want===null||summary[key]!==null&&want!==null&&Math.abs(summary[key]-want)<1e-8,`${name} ${key}: ${summary[key]} vs ${want}`);}
 }
});

test('price bounds are inclusive, clamp to valid scope, and reject invalid or empty intersections',()=>{
 assert.deepEqual(normalizePriceRange(0,6000000),{valid:true,min:10000,max:5000000,empty:false});
 assert.deepEqual(normalizePriceRange(500000,100000),{valid:false,min:null,max:null});
 assert.deepEqual(normalizePriceRange(0,9999),{valid:true,min:null,max:null,empty:true});
 const fixture=[{city:'Edge',state:'ZZ',university:'Test',sale_price:10000,beds:1},{city:'Edge',state:'ZZ',university:'Test',sale_price:5000000,beds:2},{city:'Edge',state:'ZZ',university:'Test',sale_price:9999,beds:3},{city:'Edge',state:'ZZ',university:'Test',sale_price:5000001,beds:4}];
 const result=filterExplorationRows(fixture,{...createExplorationState(),minPrice:10000,maxPrice:5000000});assert.deepEqual(result.rows.map(x=>x.sale_price),[10000,5000000]);
});

test('missing dates and distances are not converted to zero in exploration statistics',()=>{
 const fixture=[{city:'One',state:'AA',university:'U',sale_price:10000,list_date:'',contract_date:'2024-01-03',miles_to_campus:null},{city:'Two',state:'BB',university:'V',sale_price:20000,list_date:'2024-01-01',contract_date:'2024-01-05',miles_to_campus:3}];
 const summary=summarizeExploration(filterExplorationRows(fixture).rows);
 assert.equal(summary.salesCount,2);assert.equal(summary.daysCount,1);assert.equal(summary.medianDays,4);assert.equal(summary.distanceCount,1);assert.equal(summary.medianDistance,3);
});

test('exploration chart updates for new filtered rows and shows friendly empty state',()=>{
 const target={setAttribute(_k,v){this.label=v},set className(v){this.cls=v},set innerHTML(v){this.html=v},set textContent(v){this.text=v}};
 const first=filterExplorationRows(rows,{...createExplorationState(),city:'Davis, CA'}).rows;renderMedianPriceChart(target,first);assert.match(target.html,/Davis/);const davisChart=target.html;
 const second=filterExplorationRows(rows,{...createExplorationState(),city:'Urbana, IL'}).rows;renderMedianPriceChart(target,second);assert.match(target.html,/Urbana/);assert.notEqual(target.html,davisChart);
 renderMedianPriceChart(target,[]);assert.match(target.text,/No qualifying sales/);
});
