#!/usr/bin/env python3
"""Independent Q7-Q10 reference cases using CSV + exact rational summaries."""
import csv, json, statistics
from collections import defaultdict
from datetime import date
from decimal import Decimal
from fractions import Fraction
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
LOW,HIGH=Decimal(10000),Decimal(5000000)

def num(v): return None if v=='' else Decimal(v)
def med(v): return statistics.median(v) if v else None
def frac(v): return Fraction(v) if v is not None else None
def show(v): return str(v.numerator) if isinstance(v,Fraction) and v.denominator==1 else f'{v.numerator}/{v.denominator}' if isinstance(v,Fraction) else str(v) if v is not None else None
with (ROOT/'data/college_town_home_sales.csv').open(newline='',encoding='utf-8') as f: rows=list(csv.DictReader(f))
for r in rows:
 for k in ('sale_price','beds','miles_to_campus'): r[k]=num(r[k])

def valid(r): return r['sale_price'] is not None and LOW<=r['sale_price']<=HIGH
def city(r): return f"{r['city']}, {r['state']}"
def q7(bed):
 g=defaultdict(list)
 for r in rows:
  if valid(r) and r['beds']==bed:g[city(r)].append(r['sale_price'])
 return {c:{'count':len(g[c]),'median':med(g[c])} for c in sorted({city(r) for r in rows})}
def q8(lo,hi):
 if lo is None or hi is None or lo>hi:return {'invalid':True,'results':{}}
 lo,hi=max(lo,LOW),min(hi,HIGH)
 g=defaultdict(list)
 for r in rows:
  if not valid(r) or not lo<=r['sale_price']<=hi or not r['list_date'] or not r['contract_date']:continue
  g[city(r)].append((date.fromisoformat(r['contract_date'])-date.fromisoformat(r['list_date'])).days)
 return {'invalid':False,'results':{c:{'count':len(g[c]),'median':med(g[c])} for c in sorted({city(r) for r in rows})}}
def q9(c,y):
 m=[0]*12
 for r in rows:
  if city(r)==c and r['sale_date']:
   d=date.fromisoformat(r['sale_date'])
   if d.year==y:m[d.month-1]+=1
 return m
def q10(u,budget,beds):
 matches=[r for r in rows if valid(r) and r['university']==u and r['sale_price']<=min(budget,HIGH) and r['beds'] is not None and r['beds']>=beds]
 distances=[r['miles_to_campus'] for r in matches if r['miles_to_campus'] is not None]
 return {'count':len(matches),'used':len(distances),'median':med(distances)}
scenarios={'q7':{str(b):q7(b) for b in (2,4,6,99)},'q8':{f'{a}:{b}':q8(Decimal(a),Decimal(b)) for a,b in ((100000,200000),(250000,600000),(0,1000),(300000,200000))},'q9':{f'{c}|{y}':q9(c,y) for c,y in (('Madison, WI',2024),('Athens, GA',2025),('Davis, CA',2023))},'q10':{f'{u}|{b}|{bed}':q10(u,Decimal(b),bed) for u,b,bed in (('University of California, Davis',500000,3),('Purdue University',300000,2),('University of Georgia',10000,4),('University of Michigan',5000000,1))}}
# Boundary/missing-value fixture: inclusive price bounds, missing dates excluded
# from Q8, and missing campus distance counted as a sale but omitted from its median.
fixture=[{'city':'Edge','state':'ZZ','university':'Test U','sale_price':Decimal(p),'beds':2,'list_date':ld,'contract_date':cd,'sale_date':sd,'miles_to_campus':num(dist)} for p,ld,cd,sd,dist in ((10000,'2024-01-01','2024-01-11','2024-01-12','2'),(5000000,'2024-01-01','2024-01-21','2024-02-01',''),(9999,'2024-01-01','2024-01-02','2024-01-03','1'),(5000001,'2024-01-01','2024-01-02','2024-01-03','1'),(100000,'','','','3'))]
fixture_valid=[r for r in fixture if valid(r)]
assert sum(r['beds']==2 for r in fixture_valid)==3
assert len([r for r in fixture_valid if r['list_date'] and r['contract_date'] and Decimal(10000)<=r['sale_price']<=Decimal(5000000)])==2
fixture_dist=[r['miles_to_campus'] for r in fixture_valid if r['miles_to_campus'] is not None]
assert len(fixture_valid)==3 and len(fixture_dist)==2 and med(fixture_dist)==Decimal('2.5')
assert sum(bool(r['sale_date']) for r in fixture)==4
print(json.dumps(scenarios,default=show,indent=2))
