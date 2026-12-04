import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFile} from 'node:fs/promises';
import {parseRows} from '../assets/js/data.js';
import {createExplorationState,filterExplorationRows,validPriceRows,cityKey} from '../assets/js/filters.js';
import {compareMarkets,renderMarketComparison} from '../assets/js/comparison.js';
import {createSortableResultsTable,sortCityResults,summarizeCityResults} from '../assets/js/results-table.js';
import {parseShareableState,serializeShareableState,replaceShareableUrl,applyQuestionSettings} from '../assets/js/shareable-state.js';

const rows=parseRows(await readFile(new URL('../data/college_town_home_sales.csv',import.meta.url),'utf8'));
const reference=JSON.parse(execFileSync('python3',['scripts/verify_comparison_table.py'],{encoding:'utf8'}));
const near=(actual,expected,label)=>assert.ok(actual===null&&expected===null||actual!==null&&expected!==null&&Math.abs(actual-Number(expected))<1e-8,`${label}: ${actual} vs ${expected}`);
const campuses=[...new Set(rows.map(r=>r.university))].sort(),cities=[...new Set(rows.map(cityKey))].sort(),years=[...new Set(rows.map(r=>r.sale_date?.slice(0,4)).filter(Boolean))].sort(),bedrooms=[...new Set(rows.map(r=>r.beds).filter(Number.isFinite))].sort((a,b)=>a-b);
const context={campuses,cities,years,bedrooms,distanceBounds:{min:0.2,max:15.1},questionDefaults:{q7Beds:'1',q8Min:10000,q8Max:5000000,q9City:cities[0],q9Year:years.at(-1),q10Campus:campuses[0],q10Budget:5000000,q10Beds:'1'}};

test('share state serializes and restores exploration, Q7-Q10, comparison, and sort settings',()=>{
 const weirdCity='Town, ST & Borough';const ctx={...context,cities:[...cities,weirdCity],campuses:[...campuses,'University, Special & Campus']};
 const state={exploration:{campus:'University, Special & Campus',city:weirdCity,year:'2025',bedrooms:'3',minPrice:123456.75,maxPrice:456789.5,distanceMin:2.35,distanceMax:7.45,distanceActive:true,garage:'unknown'},questions:{q7Beds:'4',q8Min:110000,q8Max:450000,q9City:weirdCity,q9Year:'2024',q10Campus:'University, Special & Campus',q10Budget:345678.9,q10Beds:'3'},comparison:{type:'city',a:weirdCity,b:'Davis, CA'},sort:{by:'medianDistance',direction:'desc'}};
 const url=serializeShareableState(state,'https://example.test/project/index.html?keep=1#results');const decoded=parseShareableState(url.search,ctx);
 assert.equal(url.hash,'#results');assert.equal(url.searchParams.get('keep'),'1');assert.equal(url.searchParams.get('city'),weirdCity);assert.equal(url.searchParams.get('q9City'),weirdCity);assert.match(url.search,/Town%2C\+ST/);
 assert.deepEqual(decoded,state);
 let written='';const history={state:{x:1},replaceState(_state,_title,next){written=next;}};replaceShareableUrl(state,{location:{href:'https://example.test/index.html?old=1',pathname:'/index.html',hash:''},history});assert.match(written,/city=Town%2C\+ST/);
});

test('malformed, missing, reversed, and out-of-range URL values are normalized safely',()=>{
 const empty=parseShareableState('',context);assert.equal(empty.exploration.city,'all');assert.equal(empty.exploration.garage,'any');assert.equal(empty.exploration.distanceActive,false);assert.equal(empty.questions.q10Budget,5000000);
 const malformed=parseShareableState('?campus=forged&city=%E0%A4%A&minPrice=nope&maxPrice=9000000&distanceMin=bad&distanceMax=-20&distanceActive=1&garage=maybe&q7Beds=99&q8Min=9000000&q8Max=20&q9City=missing&q9Year=1800&q10Campus=nope&q10Budget=-10&q10Beds=99&compareType=bad&compareA=bad&sortBy=wrong&sortDir=up',context);
 assert.equal(malformed.exploration.campus,'all');assert.equal(malformed.exploration.city,'all');assert.equal(malformed.exploration.minPrice,10000);assert.equal(malformed.exploration.maxPrice,5000000);assert.equal(malformed.exploration.distanceMin,0.2);assert.equal(malformed.exploration.distanceMax,0.2);assert.equal(malformed.exploration.distanceActive,true);assert.equal(malformed.exploration.garage,'any');assert.equal(malformed.questions.q8Min,10000);assert.equal(malformed.questions.q8Max,5000000);assert.equal(malformed.questions.q10Budget,0);assert.equal(malformed.comparison.type,'city');assert.equal(malformed.sort.by,'city');
 const reversed=parseShareableState('?minPrice=500000&maxPrice=100000&distanceMin=8&distanceMax=2&distanceActive=1',context);assert.equal(reversed.exploration.minPrice,10000);assert.equal(reversed.exploration.maxPrice,5000000);assert.equal(reversed.exploration.distanceActive,false);assert.equal(reversed.exploration.distanceMin,0.2);assert.equal(reversed.exploration.distanceMax,15.1);
});

test('Q7-Q10 URL restoration applies exact values to the existing independent controls',()=>{
 const nodes=new Map(),documentRef={querySelector(selector){if(!nodes.has(selector))nodes.set(selector,{value:'',events:[],dispatchEvent(event){this.events.push(event.type);}});return nodes.get(selector);}};
 const values={q7Beds:'4',q8Min:150000,q8Max:350000,q9City:'Madison, WI',q9Year:'2024',q10Campus:campuses[0],q10Budget:400000,q10Beds:'3'};applyQuestionSettings(documentRef,values);
 for(const [selector,value]of [['#q7 [data-input="beds"]','4'],['#q8 [data-input="min"]','150000'],['#q9 [data-input="city"]','Madison, WI'],['#q10 [data-input="budget"]','400000']]){assert.equal(nodes.get(selector).value,String(value));assert.deepEqual(nodes.get(selector).events,['input']);}
});

test('city and campus comparison statistics match the independent Python references',()=>{
 for(const [type,key]of [['city','city_davis'],['city','city_gainesville'],['campus','campus_florida'],['campus','campus_purdue']]){
  const name=type==='city'?key==='city_davis'?'Davis, CA':'Gainesville, FL':key==='campus_florida'?'University of Florida':'Purdue University';const actual=compareMarkets(rows,type,name,name).first,expected=reference.comparisons[key];
  for(const field of ['sales','daysCount','distanceCount'])assert.equal(actual[field],expected[field],`${key} ${field}`);for(const field of ['medianPrice','medianDays','medianDistance'])near(actual[field],expected[field],`${key} ${field}`);
 }
 const root={set innerHTML(value){this.html=value;}};const rendered=renderMarketComparison(root,rows,'city','Davis, CA','Gainesville, FL');assert.match(root.html,/Median sale price/);assert.match(root.html,/valid prices \$10,000–\$5,000,000/);assert.notEqual(rendered.first.location,rendered.second.location);
 renderMarketComparison(root,rows,'city','Davis, CA','Davis, CA');assert.match(root.html,/Choose two different locations/);
});

test('city results table matches Python for the full view and combined exploration filters',()=>{
 const cases={all_valid_prices:validPriceRows(rows),filtered:filterExplorationRows(rows,{...createExplorationState(),city:'Gainesville, FL',year:'2024',bedrooms:'3',minPrice:100000,maxPrice:500000,distanceActive:true,distanceMin:2,distanceMax:5,garage:'yes'}).rows};
 for(const [name,filtered]of Object.entries(cases)){
  const actual=summarizeCityResults(filtered).sort((a,b)=>a.city.localeCompare(b.city)),expected=reference.tables[name].sort((a,b)=>a.city.localeCompare(b.city));assert.equal(actual.length,expected.length,name+' cities');
  for(let i=0;i<actual.length;i++){for(const field of ['city','campus','count','daysCount','distanceCount'])assert.equal(actual[i][field],expected[i][field],`${name} ${actual[i].city} ${field}`);for(const field of ['medianPrice','medianDays','medianDistance'])near(actual[i][field],expected[i][field],`${name} ${actual[i].city} ${field}`);}
 }
});

test('table sorting handles text, numbers, missing values, accessible headers, and filter updates',()=>{
 const rows=[{city:'Beta, AA',campus:'Campus B',count:2,medianPrice:200000,medianDays:null,medianDistance:5},{city:'Alpha, AA',campus:'Campus A',count:10,medianPrice:100000,medianDays:5,medianDistance:2},{city:'Gamma, AA',campus:'Campus C',count:3,medianPrice:300000,medianDays:10,medianDistance:null}];
 assert.deepEqual(sortCityResults(rows,{by:'city',direction:'asc'}).map(r=>r.city),['Alpha, AA','Beta, AA','Gamma, AA']);assert.deepEqual(sortCityResults(rows,{by:'count',direction:'asc'}).map(r=>r.count),[2,3,10]);assert.deepEqual(sortCityResults(rows,{by:'count',direction:'desc'}).map(r=>r.count),[10,3,2]);assert.deepEqual(sortCityResults(rows,{by:'medianDistance',direction:'asc'}).map(r=>r.city),['Alpha, AA','Beta, AA','Gamma, AA']);assert.deepEqual(sortCityResults(rows,{by:'medianDays',direction:'desc'}).map(r=>r.city),['Gamma, AA','Alpha, AA','Beta, AA']);
 let listener;const root={addEventListener(_type,fn){listener=fn;},set innerHTML(value){this.html=value;}};let latestSort;const table=createSortableResultsTable(root,{onSort:sort=>{latestSort=sort;}});table.render(rows);assert.match(root.html,/aria-sort="ascending"/);assert.match(root.html,/<svg viewBox="0 0 20 20" aria-hidden="true">/);listener({target:{closest:()=>({dataset:{sort:'count'}})}});assert.deepEqual(latestSort,{by:'count',direction:'asc'});table.setSort(latestSort);table.render(rows);assert.match(root.html,/aria-sort="ascending"><button type="button" data-sort="count"/);listener({target:{closest:()=>({dataset:{sort:'count'}})}});assert.deepEqual(latestSort,{by:'count',direction:'desc'});table.setSort(latestSort);table.render(rows.slice(0,1));assert.match(root.html,/aria-sort="descending"/);assert.match(root.html,/Beta, AA/);assert.doesNotMatch(root.html,/Alpha, AA/);
 const empty={addEventListener(){},set innerHTML(value){this.html=value;}};createSortableResultsTable(empty).render([]);assert.match(empty.html,/No sales match these filters/);
});
