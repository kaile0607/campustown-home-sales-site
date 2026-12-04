import { validPriceRows, cityKey } from './filters.js';
import { median } from './stats.js';
import { formatCurrency, formatCount } from './format.js';
const safe=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

export function cityMapSummaries(rows){
 const valid=validPriceRows(rows),byCity=new Map();
 for(const row of rows){const key=cityKey(row);if(!byCity.has(key))byCity.set(key,{city:key,lat:[],lng:[],sales:0,campuses:new Map()});const item=byCity.get(key);item.sales++;if(Number.isFinite(row.latitude)&&Number.isFinite(row.longitude)){item.lat.push(row.latitude);item.lng.push(row.longitude);}item.campuses.set(row.university,(item.campuses.get(row.university)||0)+1);}
 const prices=new Map();for(const row of valid){const key=cityKey(row);if(!prices.has(key))prices.set(key,[]);prices.get(key).push(row.sale_price);}
 return [...byCity.values()].map(item=>({city:item.city,latitude:median(item.lat),longitude:median(item.lng),sales:item.sales,validSales:(prices.get(item.city)||[]).length,medianValidPrice:median(prices.get(item.city)||[]),campus:[...item.campuses].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]))[0]?.[0]||null})).filter(x=>Number.isFinite(x.latitude)&&Number.isFinite(x.longitude)).sort((a,b)=>a.city.localeCompare(b.city));
}

export function mountCityMap(L,element,rows,{selectedCity='all',theme='light',onSelect=()=>{}}={}){
 const map=L.map(element,{scrollWheelZoom:false}).setView([39.5,-98.35],4);
 const tileThemes={
  light:{url:'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'},
  dark:{url:'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',attribution:'&copy; OpenStreetMap contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'}
 };
 const color=(name,fallback)=>typeof getComputedStyle==='function'?getComputedStyle(document.documentElement).getPropertyValue(name).trim()||fallback:fallback;
 let tiles,activeCity=selectedCity;
 function setTheme(nextTheme){
  theme=nextTheme==='dark'?'dark':'light';
  tiles?.remove?.();
  const tile=tileThemes[theme];
  tiles=L.tileLayer(tile.url,{maxZoom:19,attribution:tile.attribution}).addTo(map);
  if(element.dataset)element.dataset.theme=theme;
  for(const [city,{marker}] of markers){const active=city===activeCity;marker.setStyle({fillColor:active?color('--accent',theme==='dark'?'#78d4aa':'#176b55'):color('--accent-mid',theme==='dark'?'#65a986':'#72a98f'),color:color('--surface',theme==='dark'?'#18231e':'#ffffff')});}
  return theme;
 }
 const markers=new Map();
 for(const item of cityMapSummaries(rows)){
  const active=item.city===selectedCity;
  const marker=L.circleMarker([item.latitude,item.longitude],{radius:active?10:7,color:color('--surface',theme==='dark'?'#18231e':'#ffffff'),weight:2,fillColor:active?color('--accent',theme==='dark'?'#78d4aa':'#176b55'):color('--accent-mid',theme==='dark'?'#65a986':'#72a98f'),fillOpacity:.95}).addTo(map);
  marker.bindPopup(`<strong>${safe(item.city)}</strong><br>${formatCount(item.sales)} recorded sales (all prices)<br>${formatCount(item.validSales)} sales in $10,000–$5,000,000 scope<br>Median valid-scope sale price: ${item.medianValidPrice===null?'No qualifying sales':formatCurrency(item.medianValidPrice)}<br>Campus area: ${safe(item.campus||'Not reported')}`);
  marker.on('click',()=>onSelect(item.city));markers.set(item.city,{marker,item});
 }
 function select(city,openPopup=false){activeCity=city;for(const[key,entry]of markers){const active=key===city;entry.marker.setStyle({radius:active?10:7,fillColor:active?color('--accent',theme==='dark'?'#78d4aa':'#176b55'):color('--accent-mid',theme==='dark'?'#65a986':'#72a98f'),color:color('--surface',theme==='dark'?'#18231e':'#ffffff')});if(active&&openPopup)entry.marker.openPopup();}if(city!=='all'&&markers.has(city)){const {item}=markers.get(city);map.panTo([item.latitude,item.longitude]);}}
 const points=[...markers.values()].map(({item})=>[item.latitude,item.longitude]);if(points.length)map.fitBounds(points,{padding:[22,22],maxZoom:6});
 select(selectedCity,false);setTheme(theme);return {map,markers,select,setTheme};
}
