import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFile} from 'node:fs/promises';
import {parseRows} from '../assets/js/data.js';
import {cityKey,createExplorationState,distanceBounds,filterExplorationRows,resolveCityCampusSelection,updateExplorationState,validPriceRows} from '../assets/js/filters.js';
import {cityMapSummaries,mountCityMap} from '../assets/js/city-map.js';
import {bindDistanceControls} from '../assets/js/distance-controls.js';

const rows=parseRows(await readFile(new URL('../data/college_town_home_sales.csv',import.meta.url),'utf8'));
const reference=JSON.parse(execFileSync('python3',['scripts/verify_map_distance_garage.py'],{encoding:'utf8'}));
const n=value=>value===null?null:Number(value);
function compare(name,patch){const result=filterExplorationRows(rows,{...createExplorationState(),...patch});assert.equal(result.valid,true);const filtered=result.rows,distances=filtered.map(r=>r.miles_to_campus).filter(Number.isFinite),expected=reference.cases[name];assert.equal(filtered.length,expected.count,name+' count');assert.equal(distances.length,expected.distanceCount,name+' distance count');const actual=distances.length?distances.sort((a,b)=>a-b)[Math.floor((distances.length-1)/2)]===distances[Math.floor(distances.length/2)]?distances[Math.floor(distances.length/2)]:(distances[Math.floor((distances.length-1)/2)]+distances[Math.floor(distances.length/2)])/2:null;assert.ok(actual===null&&n(expected.medianDistance)===null||Math.abs(actual-n(expected.medianDistance))<1e-9,`${name} median distance ${actual} vs ${expected.medianDistance}`);}

test('city map has 18 grouped locations with dataset-derived median coordinates',()=>{
 const summaries=cityMapSummaries(rows);assert.equal(summaries.length,18);assert.equal(summaries.length,reference.cityCount);
 for(const item of summaries){const expected=reference.locations[item.city];assert.ok(expected,`Python location ${item.city}`);assert.ok(Math.abs(item.latitude-n(expected.latitude))<1e-8);assert.ok(Math.abs(item.longitude-n(expected.longitude))<1e-8);}
 assert.deepEqual(cityMapSummaries([{city:'Missing',state:'ZZ',latitude:null,longitude:null,university:'Unknown',sale_price:10000}]),[]);
});

test('actual Leaflet renderer keeps the same OSM layer and selection across themes',async()=>{
 const map={center:[40,-90],zoom:5,setView(center,zoom){this.center=center;this.zoom=zoom;return this;},panTo(point){this.lastPan=point;this.center=point;},fitBounds(points){this.bounds=points;},invalidateSize(){}};
 const created=[],tileLayers=[];const element={dataset:{}};const makeMarker=(point,style)=>{const marker={point,style,popup:'',handlers:{},addTo(){return this;},bindPopup(html){this.popup=html;return this;},on(event,fn){this.handlers[event]=fn;return this;},setStyle(next){this.style={...this.style,...next};},openPopup(){this.opened=true;}};created.push(marker);return marker;};
 const L={map:()=>map,tileLayer:(url,options)=>{const layer={url,options,removed:false,addTo(){return this;},remove(){this.removed=true;}};tileLayers.push(layer);return layer;},circleMarker:makeMarker};let selected='all',selectedSales=0;
 const control=mountCityMap(L,element,rows,{onSelect:city=>{selected=city;selectedSales=filterExplorationRows(rows,{...createExplorationState(),city}).rows.length;}});assert.equal(control.markers.size,18);assert.equal(created.length,18);assert.equal(map.bounds.length,18);assert.match([...control.markers.values()][0].marker.popup,/valid-scope sale price/i);assert.equal(tileLayers.length,1);assert.equal(tileLayers[0].url,'https://tile.openstreetmap.org/{z}/{x}/{y}.png');assert.match(tileLayers[0].options.attribution,/openstreetmap.org\/copyright/i);
 const marker=control.markers.get('Davis, CA').marker;marker.handlers.click();assert.equal(selected,'Davis, CA');assert.equal(selectedSales,reference.cases.map_davis.count);control.select(selected,true);assert.equal(marker.style.radius,10);assert.equal(marker.opened,true);assert.ok(map.lastPan);control.select('all');assert.equal(marker.style.radius,7);
 control.select('Davis, CA');const popup=marker.popup,lightColor=marker.style.fillColor,view=[map.center,map.zoom];control.setTheme('dark');assert.equal(tileLayers.length,1);assert.equal(tileLayers[0].removed,false);assert.equal(element.dataset.theme,'dark');assert.equal(marker.style.fillColor,'#78d4aa');assert.notEqual(marker.style.fillColor,lightColor);assert.equal(marker.popup,popup);assert.deepEqual([map.center,map.zoom],view);control.setTheme('light');assert.equal(element.dataset.theme,'light');assert.equal(marker.style.fillColor,'#176b55');assert.equal(tileLayers.length,1);assert.deepEqual([map.center,map.zoom],view);
 const css=await readFile(new URL('../assets/css/styles.css',import.meta.url),'utf8');assert.match(css,/\.city-map\[data-theme="dark"\] \.leaflet-tile-pane\{filter:/);assert.doesNotMatch(css,/\.city-map\[data-theme="dark"\].*(?:leaflet-marker|leaflet-popup|leaflet-control)/);
 const html=await readFile(new URL('../index.html',import.meta.url),'utf8');assert.match(html,/assets\/vendor\/leaflet\/leaflet\.css/);assert.match(html,/assets\/vendor\/leaflet\/leaflet\.js/);assert.doesNotMatch(html,/unpkg\.com\/leaflet/);
});

test('map choice synchronizes city and resolves conflicting campus selection',()=>{
 const state={...createExplorationState(),campus:'University of Florida',city:'all'};
 const next=resolveCityCampusSelection(state,'Davis, CA',city=>city==='Davis, CA'?'University of California, Davis':'University of Florida');
 assert.equal(next.city,'Davis, CA');assert.equal(next.campus,'University of California, Davis');
 const campusReset=resolveCityCampusSelection(next,'all',()=>null);assert.equal(campusReset.city,'all');assert.equal(campusReset.campus,'University of California, Davis');
 compare('map_davis',{city:'Davis, CA'});compare('map_gainesville',{city:'Gainesville, FL'});
});

test('distance bounds include the complete dataset range and slider and number fields stay synchronized',()=>{
 const bounds=distanceBounds(rows);assert.deepEqual(bounds,{min:0.2,max:15.1});
 const input=()=>({value:'',style:{},listeners:{},addEventListener(event,fn){this.listeners[event]=fn;}});
 const controls={rangeMin:input(),rangeMax:input(),numberMin:input(),numberMax:input(),selection:{style:{}}},changes=[];
 const control=bindDistanceControls(controls,bounds,change=>changes.push(change));
 controls.numberMin.value='2.';controls.numberMin.listeners.input();assert.equal(controls.numberMin.value,'2.');assert.equal(controls.rangeMin.value,'2');
 controls.numberMin.value='2.35';controls.numberMin.listeners.input();assert.equal(controls.rangeMin.value,'2.35');assert.equal(controls.numberMin.value,'2.35');assert.equal(changes.at(-1).min,2.35);
 controls.rangeMax.value='7.25';controls.rangeMax.listeners.input();assert.equal(controls.numberMax.value,'7.25');assert.equal(controls.rangeMax.value,'7.25');assert.equal(changes.at(-1).max,7.25);
 controls.rangeMin.value='2';controls.rangeMin.listeners.input();assert.equal(controls.numberMin.value,'2');assert.equal(controls.rangeMin.value,'2');
 controls.numberMin.value='';controls.numberMin.listeners.input();assert.ok(Number.isNaN(changes.at(-1).min));
 control.reset();assert.deepEqual(changes.at(-1),{min:null,max:null,active:false});assert.equal(controls.numberMin.value,'0.2');assert.equal(controls.numberMax.value,'15.1');
});

test('distance ranges include both endpoints and missing values survive only while inactive',()=>{
 const fixture=[{sale_price:10000,miles_to_campus:null},{sale_price:20000,miles_to_campus:2},{sale_price:30000,miles_to_campus:3}];
 assert.deepEqual(filterExplorationRows(fixture).rows,fixture);
 assert.deepEqual(filterExplorationRows(fixture,{...createExplorationState(),distanceActive:true,distanceMin:2,distanceMax:3}).rows,fixture.slice(1));
 assert.equal(filterExplorationRows(fixture,{...createExplorationState(),distanceActive:true,distanceMin:3.1,distanceMax:3}).valid,false);
 compare('distance_inclusive',{distanceActive:true,distanceMin:2,distanceMax:2});
});

test('all garage options match actual valid-price counts and unknown does not mean No',()=>{
 const valid=validPriceRows(rows),counts={yes:0,no:0,unknown:0};for(const row of valid)counts[row.has_garage===1?'yes':row.has_garage===0?'no':'unknown']++;
 assert.deepEqual(counts,reference.garageValidPrice);assert.deepEqual(counts,{yes:25435,no:9936,unknown:0});
 for(const garage of ['yes','no','unknown'])compare(`garage_${garage}`,{garage});
 const fixture=[{sale_price:10000,has_garage:1},{sale_price:10000,has_garage:0},{sale_price:10000,has_garage:null},{sale_price:10000,has_garage:undefined}];
 assert.deepEqual(filterExplorationRows(fixture,{...createExplorationState(),garage:'yes'}).rows,[fixture[0]]);assert.deepEqual(filterExplorationRows(fixture,{...createExplorationState(),garage:'no'}).rows,[fixture[1]]);assert.deepEqual(filterExplorationRows(fixture,{...createExplorationState(),garage:'unknown'}).rows,fixture.slice(2));
});

test('combined city, year, bedrooms, price, distance, and garage matches independent Python',()=>{
 compare('combined',{city:'Gainesville, FL',year:'2024',bedrooms:'3',minPrice:100000,maxPrice:500000,distanceActive:true,distanceMin:2,distanceMax:5,garage:'yes'});
 compare('empty',{city:'Davis, CA',distanceActive:true,distanceMin:15,distanceMax:15.1,garage:'unknown'});
});
