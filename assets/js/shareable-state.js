import { DEFAULT_EXPLORATION_STATE, VALID_PRICE_MAX, VALID_PRICE_MIN } from './filters.js';

const parseNumber=(value,fallback)=>{if(value===null||value.trim()==='')return fallback;const parsed=Number(value);return Number.isFinite(parsed)?parsed:fallback;};
const pick=(value,choices,fallback)=>choices.includes(value)?value:fallback;
const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
const SORT_COLUMNS=new Set(['city','campus','count','medianPrice','medianDays','medianDistance']);

export function parseShareableState(search,context){
 const params=new URLSearchParams(search);
 const campusOptions=context.campuses||[],cityOptions=context.cities||[],yearOptions=context.years||[],bedOptions=(context.bedrooms||[]).map(String);
 let minPrice=parseNumber(params.get('minPrice'),DEFAULT_EXPLORATION_STATE.minPrice),maxPrice=parseNumber(params.get('maxPrice'),DEFAULT_EXPLORATION_STATE.maxPrice);
 minPrice=clamp(minPrice,VALID_PRICE_MIN,VALID_PRICE_MAX);maxPrice=clamp(maxPrice,VALID_PRICE_MIN,VALID_PRICE_MAX);
 if(minPrice>maxPrice){minPrice=DEFAULT_EXPLORATION_STATE.minPrice;maxPrice=DEFAULT_EXPLORATION_STATE.maxPrice;}
 const bounds=context.distanceBounds||{min:0,max:0};
 let distanceMin=clamp(parseNumber(params.get('distanceMin'),bounds.min),bounds.min,bounds.max),distanceMax=clamp(parseNumber(params.get('distanceMax'),bounds.max),bounds.min,bounds.max);
 let distanceActive=params.get('distanceActive')==='1';if(distanceMin>distanceMax){distanceMin=bounds.min;distanceMax=bounds.max;distanceActive=false;}
 const type=params.get('compareType')==='campus'?'campus':'city',compareOptions=type==='city'?cityOptions:campusOptions;
 const first=compareOptions[0]??'',second=compareOptions.find(x=>x!==first)??first;
 const q8MinRaw=parseNumber(params.get('q8Min'),VALID_PRICE_MIN),q8MaxRaw=parseNumber(params.get('q8Max'),VALID_PRICE_MAX);
 let q8Min=clamp(q8MinRaw,VALID_PRICE_MIN,VALID_PRICE_MAX),q8Max=clamp(q8MaxRaw,VALID_PRICE_MIN,VALID_PRICE_MAX);if(q8Min>q8Max){q8Min=VALID_PRICE_MIN;q8Max=VALID_PRICE_MAX;}
 const defaults=context.questionDefaults||{};
 const questions={
  q7Beds:pick(params.get('q7Beds'),bedOptions,String(defaults.q7Beds??bedOptions[0]??'')),
  q8Min,q8Max,
  q9City:pick(params.get('q9City'),cityOptions,defaults.q9City??cityOptions[0]??''),
  q9Year:pick(params.get('q9Year'),yearOptions.map(String),String(defaults.q9Year??yearOptions.at(-1)??'')),
  q10Campus:pick(params.get('q10Campus'),campusOptions,defaults.q10Campus??campusOptions[0]??''),
  q10Budget:Math.max(0,parseNumber(params.get('q10Budget'),defaults.q10Budget??VALID_PRICE_MAX)),
  q10Beds:pick(params.get('q10Beds'),bedOptions,String(defaults.q10Beds??'1'))
 };
 const comparisonOptions=type==='city'?cityOptions:campusOptions;
 const comparison={type,a:pick(params.get('compareA'),comparisonOptions,comparisonOptions[0]??''),b:pick(params.get('compareB'),comparisonOptions,comparisonOptions.find(x=>x!==(comparisonOptions[0]??''))??comparisonOptions[0]??'')};
 const sortBy=SORT_COLUMNS.has(params.get('sortBy'))?params.get('sortBy'):'city';
 return {exploration:{
  campus:pick(params.get('campus'),campusOptions,'all'),city:pick(params.get('city'),cityOptions,'all'),
  year:pick(params.get('year'),yearOptions.map(String),'all'),bedrooms:pick(params.get('bedrooms'),['all',...bedOptions],'all'),
  minPrice,maxPrice,distanceMin,distanceMax,distanceActive,
  garage:pick(params.get('garage'),['any','yes','no','unknown'],'any')
 },questions,comparison,sort:{by:sortBy,direction:params.get('sortDir')==='desc'?'desc':'asc'}};
}

export function serializeShareableState(state,baseUrl='https://example.invalid/'){
 const url=new URL(baseUrl),p=url.searchParams,e=state.exploration,q=state.questions,c=state.comparison,s=state.sort;
 const fields={campus:e.campus,city:e.city,year:e.year,bedrooms:e.bedrooms,minPrice:e.minPrice,maxPrice:e.maxPrice,distanceMin:e.distanceMin,distanceMax:e.distanceMax,distanceActive:e.distanceActive?'1':'0',garage:e.garage,
  q7Beds:q.q7Beds,q8Min:q.q8Min,q8Max:q.q8Max,q9City:q.q9City,q9Year:q.q9Year,q10Campus:q.q10Campus,q10Budget:q.q10Budget,q10Beds:q.q10Beds,
  compareType:c.type,compareA:c.a,compareB:c.b,sortBy:s.by,sortDir:s.direction};
 for(const [key,value]of Object.entries(fields))p.set(key,String(value));
 url.search=p.toString();return url;
}

export function replaceShareableUrl(state,{location=globalThis.location,history=globalThis.history}={}){
 if(!location||!history)return null;const next=serializeShareableState(state,location.href);history.replaceState(history.state,'',`${next.pathname}${next.search}${next.hash}`);return next.href;
}

export function applyQuestionSettings(documentRef,settings){
 const mappings=[['q7','beds',settings.q7Beds],['q8','min',settings.q8Min],['q8','max',settings.q8Max],['q9','city',settings.q9City],['q9','year',settings.q9Year],['q10','campus',settings.q10Campus],['q10','budget',settings.q10Budget],['q10','beds',settings.q10Beds]];
 for(const [section,key,value]of mappings){const input=documentRef.querySelector(`#${section} [data-input="${key}"]`);if(!input)continue;input.value=String(value);input.dispatchEvent(new Event('input',{bubbles:true}));}
}
