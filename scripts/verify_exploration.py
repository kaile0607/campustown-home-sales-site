#!/usr/bin/env python3
"""Independent reference results for global market-exploration filter scenarios."""
import csv,json,statistics
from collections import defaultdict
from datetime import date
from decimal import Decimal
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1];LOW=Decimal(10000);HIGH=Decimal(5000000)
with (ROOT/'data/college_town_home_sales.csv').open(newline='',encoding='utf-8') as f: rows=list(csv.DictReader(f))
for r in rows:
 for k in ('sale_price','beds','miles_to_campus'):r[k]=None if r[k]=='' else Decimal(r[k])
def city(r):return f"{r['city']}, {r['state']}"
cases={
 'default':{},'campus_only':{'campus':'University of Florida'},'city_only':{'city':'Davis, CA'},
 'year_only':{'year':'2024'},'bedrooms_only':{'bedrooms':'3'},'price_only':{'minPrice':100000,'maxPrice':300000},
 'combined':{'campus':'University of Florida','city':'Gainesville, FL','year':'2024','bedrooms':'3','minPrice':100000,'maxPrice':500000},
 'mismatch_empty':{'campus':'University of Florida','city':'Davis, CA'},'boundary_scope':{'minPrice':0,'maxPrice':6000000},
 'outside_scope_empty':{'minPrice':0,'maxPrice':9999},'invalid_range':{'minPrice':500000,'maxPrice':100000}}
def analyze(state):
 lo=Decimal(str(state.get('minPrice',10000)));hi=Decimal(str(state.get('maxPrice',5000000)))
 if lo>hi:return {'valid':False,'count':None}
 lo=max(lo,LOW);hi=min(hi,HIGH)
 if lo>hi:return {'valid':True,'count':0,'medianPrice':None,'priceCount':0,'medianDays':None,'daysCount':0,'medianDistance':None,'distanceCount':0,'cities':0,'campuses':0}
 chosen=[r for r in rows if r['sale_price'] is not None and lo<=r['sale_price']<=hi and (state.get('campus') is None or r['university']==state['campus']) and (state.get('city') is None or city(r)==state['city']) and (state.get('year') is None or r['sale_date'][:4]==str(state['year'])) and (state.get('bedrooms') is None or r['beds']==Decimal(str(state['bedrooms'])))]
 prices=[r['sale_price'] for r in chosen]
 dom=[(date.fromisoformat(r['contract_date'])-date.fromisoformat(r['list_date'])).days for r in chosen if r['list_date'] and r['contract_date']]
 distance=[r['miles_to_campus'] for r in chosen if r['miles_to_campus'] is not None]
 return {'valid':True,'count':len(chosen),'medianPrice':statistics.median(prices) if prices else None,'priceCount':len(prices),'medianDays':statistics.median(dom) if dom else None,'daysCount':len(dom),'medianDistance':statistics.median(distance) if distance else None,'distanceCount':len(distance),'cities':len({city(r) for r in chosen}),'campuses':len({r['university'] for r in chosen})}
class Encoder(json.JSONEncoder):
 def default(self,obj):
  if isinstance(obj,Decimal):return str(obj)
  return super().default(obj)
print(json.dumps({k:analyze(v) for k,v in cases.items()},cls=Encoder,indent=2))
