#!/usr/bin/env python3
"""Independent references for the comparison cards and city results table."""
import csv, json, statistics
from collections import defaultdict
from datetime import date
from decimal import Decimal
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]
LOW,HIGH=Decimal('10000'),Decimal('5000000')
with (ROOT/'data/college_town_home_sales.csv').open(newline='',encoding='utf-8') as source:
    rows=list(csv.DictReader(source))
for row in rows:
    for key in ('sale_price','miles_to_campus'):
        row[key]=Decimal(row[key]) if row[key] else None

def city(row):return f"{row['city']}, {row['state']}"
def med(values):return statistics.median(values) if values else None
def valid(row):return row['sale_price'] is not None and LOW<=row['sale_price']<=HIGH
def market(group,location):
    selected=[r for r in rows if valid(r) and (city(r)==location if group=='city' else r['university']==location)]
    days=[(date.fromisoformat(r['contract_date'])-date.fromisoformat(r['list_date'])).days for r in selected if r['list_date'] and r['contract_date']]
    distances=[r['miles_to_campus'] for r in selected if r['miles_to_campus'] is not None]
    return {'sales':len(selected),'medianPrice':med([r['sale_price'] for r in selected]),'medianDays':med(days),'daysCount':len(days),'medianDistance':med(distances),'distanceCount':len(distances)}

def city_table(selected):
    groups=defaultdict(list)
    for row in selected:groups[city(row)].append(row)
    result=[]
    for name,group in groups.items():
        days=[(date.fromisoformat(r['contract_date'])-date.fromisoformat(r['list_date'])).days for r in group if r['list_date'] and r['contract_date']]
        distances=[r['miles_to_campus'] for r in group if r['miles_to_campus'] is not None]
        campuses=sorted({r['university'] for r in group if r['university']})
        result.append({'city':name,'campus':', '.join(campuses),'count':len(group),'medianPrice':med([r['sale_price'] for r in group]),'medianDays':med(days),'daysCount':len(days),'medianDistance':med(distances),'distanceCount':len(distances)})
    return result

cases={'all_valid_prices':[r for r in rows if valid(r)],
       'filtered':[r for r in rows if valid(r) and city(r)=='Gainesville, FL' and r['sale_date'][:4]=='2024' and r['beds']=='3' and Decimal('100000')<=r['sale_price']<=Decimal('500000') and Decimal('2')<=r['miles_to_campus']<=Decimal('5') and r['has_garage']=='1']}
comparisons={'city_davis':market('city','Davis, CA'),'city_gainesville':market('city','Gainesville, FL'),'campus_florida':market('campus','University of Florida'),'campus_purdue':market('campus','Purdue University')}
print(json.dumps({'rowCount':len(rows),'validPriceCount':sum(valid(r) for r in rows),'comparisons':comparisons,'tables':{name:city_table(selected) for name,selected in cases.items()}},default=lambda value:str(value) if isinstance(value,Decimal) else None,indent=2))
