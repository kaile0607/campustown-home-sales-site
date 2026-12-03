#!/usr/bin/env python3
"""Independent Python references for the map, distance, and garage controls."""
import csv, json, statistics
from collections import Counter, defaultdict
from decimal import Decimal
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]
LOW,HIGH=Decimal('10000'),Decimal('5000000')
with (ROOT/'data/college_town_home_sales.csv').open(newline='',encoding='utf-8') as f:
    rows=list(csv.DictReader(f))
for row in rows:
    for key in ('sale_price','beds','miles_to_campus','latitude','longitude','has_garage'):
        row[key]=Decimal(row[key]) if row[key] else None

def city(row): return f"{row['city']}, {row['state']}"
def median(values): return statistics.median(values) if values else None

valid=[r for r in rows if r['sale_price'] is not None and LOW<=r['sale_price']<=HIGH]
garage=Counter('yes' if r['has_garage']==1 else 'no' if r['has_garage']==0 else 'unknown' for r in valid)
grouped=defaultdict(list)
for row in rows:
    if row['latitude'] is not None and row['longitude'] is not None:
        grouped[city(row)].append(row)
locations={name:{'latitude':median([r['latitude'] for r in group]),'longitude':median([r['longitude'] for r in group]),'sales':len(group)} for name,group in grouped.items()}

def count(patch):
    selected=[]
    for r in rows:
        if r['sale_price'] is None or not LOW<=r['sale_price']<=HIGH: continue
        if patch.get('city') and city(r)!=patch['city']: continue
        if patch.get('year') and (not r['sale_date'] or r['sale_date'][:4]!=str(patch['year'])): continue
        if patch.get('bedrooms') is not None and r['beds']!=Decimal(str(patch['bedrooms'])): continue
        if patch.get('minPrice') is not None and r['sale_price']<max(LOW,Decimal(str(patch['minPrice']))): continue
        if patch.get('maxPrice') is not None and r['sale_price']<LOW: continue
        if patch.get('maxPrice') is not None and r['sale_price']>min(HIGH,Decimal(str(patch['maxPrice']))): continue
        if patch.get('distanceActive'):
            if r['miles_to_campus'] is None or r['miles_to_campus']<Decimal(str(patch['distanceMin'])) or r['miles_to_campus']>Decimal(str(patch['distanceMax'])): continue
        garage_filter=patch.get('garage','any')
        actual='yes' if r['has_garage']==1 else 'no' if r['has_garage']==0 else 'unknown'
        if garage_filter!='any' and actual!=garage_filter: continue
        selected.append(r)
    distances=[r['miles_to_campus'] for r in selected if r['miles_to_campus'] is not None]
    return {'count':len(selected),'distanceCount':len(distances),'medianDistance':median(distances)}

cases={
    'map_davis':{'city':'Davis, CA'},
    'map_gainesville':{'city':'Gainesville, FL'},
    'distance_inclusive':{'distanceActive':True,'distanceMin':'2.0','distanceMax':'2.0'},
    'garage_yes':{'garage':'yes'},'garage_no':{'garage':'no'},'garage_unknown':{'garage':'unknown'},
    'combined':{'city':'Gainesville, FL','year':2024,'bedrooms':3,'minPrice':100000,'maxPrice':500000,'distanceActive':True,'distanceMin':'2.0','distanceMax':'5.0','garage':'yes'},
    'empty':{'city':'Davis, CA','distanceActive':True,'distanceMin':'15.0','distanceMax':'15.1','garage':'unknown'},
}
print(json.dumps({'rowCount':len(rows),'validPriceCount':len(valid),'garageValidPrice':{key:garage[key] for key in ('yes','no','unknown')},'cityCount':len(locations),'locations':locations,'cases':{name:count(case) for name,case in cases.items()}},default=lambda x:str(x) if isinstance(x,Decimal) else None,indent=2))
