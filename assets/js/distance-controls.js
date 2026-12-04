const clamp=(value,bounds)=>Math.max(bounds.min,Math.min(bounds.max,value));

// Pair a dual range input with precise numeric inputs. Values are bounded to
// the observed dataset extent, and numeric entries retain their decimal value.
export function bindDistanceControls({rangeMin,rangeMax,numberMin,numberMax,selection},bounds,onChange){
 const values={min:bounds.min,max:bounds.max};
 for(const input of [rangeMin,rangeMax]){input.min=String(bounds.min);input.max=String(bounds.max);input.step='any';}
 for(const input of [numberMin,numberMax]){input.min=String(bounds.min);input.max=String(bounds.max);input.step='any';}
 const paint=()=>{const span=bounds.max-bounds.min||1;selection.style.left=`${(values.min-bounds.min)/span*100}%`;selection.style.width=`${(values.max-values.min)/span*100}%`;};
 const sync=()=>{rangeMin.value=numberMin.value=String(values.min);rangeMax.value=numberMax.value=String(values.max);paint();};
 const emit=()=>onChange({min:values.min,max:values.max,active:true});
 const set=(which,raw,preserveNumberText=false)=>{
  const value=clamp(Number(raw),bounds),other=which==='min'?'max':'min';
  values[which]=which==='min'?Math.min(value,values.max):Math.max(value,values.min);
  const ownNumber=which==='min'?numberMin:numberMax,otherNumber=other==='min'?numberMin:numberMax,ownRange=which==='min'?rangeMin:rangeMax,otherRange=other==='min'?rangeMin:rangeMax;
  ownRange.value=String(values[which]);otherRange.value=String(values[other]);otherNumber.value=String(values[other]);
  // Keep intermediate text such as "2." editable while the range value is synced.
  ownNumber.value=preserveNumberText&&values[which]===value?raw:String(values[which]);
  paint();emit();
 };
 const setFromNumber=(which,input)=>{
  const raw=input.value.trim();
  if(raw===''||!Number.isFinite(Number(raw))){onChange({min:which==='min'?NaN:values.min,max:which==='max'?NaN:values.max,active:true});return;}
  set(which,raw,true);
 };
 rangeMin.value=numberMin.value=String(values.min);rangeMax.value=numberMax.value=String(values.max);paint();
 rangeMin.addEventListener('input',()=>set('min',rangeMin.value));
 rangeMax.addEventListener('input',()=>set('max',rangeMax.value));
 numberMin.addEventListener('input',()=>setFromNumber('min',numberMin));
 numberMax.addEventListener('input',()=>setFromNumber('max',numberMax));
 return {
  restore(min,max,active){values.min=clamp(Number.isFinite(min)?min:bounds.min,bounds);values.max=clamp(Number.isFinite(max)?max:bounds.max,bounds);if(values.min>values.max){values.min=bounds.min;values.max=bounds.max;active=false;}sync();onChange(active?{min:values.min,max:values.max,active:true}:{min:null,max:null,active:false});},
  reset(){values.min=bounds.min;values.max=bounds.max;sync();onChange({min:null,max:null,active:false});}
 };
}
