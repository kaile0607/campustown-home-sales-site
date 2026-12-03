#!/usr/bin/env python3
"""Independent Q1-Q6 reference calculations using only Python's standard library."""
import csv
import json
import statistics
from collections import defaultdict
from datetime import date
from decimal import Decimal
from fractions import Fraction
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CSV = ROOT / 'data' / 'college_town_home_sales.csv'
LOW, HIGH = Decimal('10000'), Decimal('5000000')

def number(value):
    return None if value == '' else Decimal(value)

def valid_price(row):
    return row['sale_price'] is not None and LOW <= row['sale_price'] <= HIGH

def median(values):
    return statistics.median(values) if values else None

def mean(values):
    return sum((Fraction(v) for v in values), Fraction(0)) / len(values) if values else None

def key_city(row):
    return f"{row['city']}, {row['state']}"

def result_rows(groups, stats_fn):
    return {key: stats_fn(rows) for key, rows in sorted(groups.items())}

def main():
    with CSV.open(newline='', encoding='utf-8') as f:
        raw = list(csv.DictReader(f))
    rows=[]
    for source in raw:
        row=dict(source)
        for field in ('sale_price','tax_annual_amount'):
            row[field]=number(row[field])
        rows.append(row)

    all_cities=defaultdict(list)
    for row in rows: all_cities[key_city(row)].append(row)
    q1={city: median([r['sale_price'] for r in sales if valid_price(r)]) for city,sales in sorted(all_cities.items())}
    q1_top=max(v for v in q1.values() if v is not None)

    q2={city:{'mean':mean([r['sale_price'] for r in sales if r['sale_price'] is not None]),
              'median':median([r['sale_price'] for r in sales if r['sale_price'] is not None])}
        for city,sales in sorted(all_cities.items())}
    for values in q2.values():
        values['gap_percent']=(Fraction(values['mean'])-Fraction(values['median']))/Fraction(values['median'])*100 if values['median'] else None
    largest_gap=max(x['gap_percent'] for x in q2.values() if x['gap_percent'] is not None)

    def ranks(groups):
        means={city:mean([r['sale_price'] for r in sales if r['sale_price'] is not None]) for city,sales in groups.items()}
        ordered=sorted(means, key=lambda c:(-means[c],c))
        return {city:{'rank':i+1,'mean':means[city]} for i,city in enumerate(ordered)}
    all_ranks=ranks(all_cities)
    valid_cities=defaultdict(list)
    for row in rows:
        if valid_price(row): valid_cities[key_city(row)].append(row)
    valid_ranks=ranks(valid_cities)
    q3={city:{'all_rows_rank':v['rank'],'all_rows_mean':v['mean'],
              'valid_price_rank':valid_ranks[city]['rank'],'valid_price_mean':valid_ranks[city]['mean'],
              'rank_change_positions':valid_ranks[city]['rank']-v['rank']}
        for city,v in all_ranks.items()}

    campuses=defaultdict(list)
    for row in rows: campuses[row['university']].append(row)
    year_medians={}
    for campus,sales in campuses.items():
        year_medians[campus]={}
        for year in (2024,2025):
            prices=[]
            for r in sales:
                if valid_price(r) and r['sale_date']:
                    d=date.fromisoformat(r['sale_date'])
                    if d.year==year: prices.append(r['sale_price'])
            year_medians[campus][str(year)]=median(prices)
    q4={campus:{**ys,'percent_change':(Fraction(ys['2025'])-Fraction(ys['2024']))/Fraction(ys['2024'])*100 if ys['2024'] is not None and ys['2025'] is not None and ys['2024'] else None}
        for campus,ys in sorted(year_medians.items())}
    largest_increase=max((x['percent_change'] for x in q4.values() if x['percent_change'] is not None),default=None)

    q5={}
    for campus,sales in sorted(campuses.items()):
        dom=[]
        for r in sales:
            if not valid_price(r) or not r['list_date'] or not r['contract_date']: continue
            dom.append((date.fromisoformat(r['contract_date'])-date.fromisoformat(r['list_date'])).days)
        q5[campus]={'median_days_on_market':median(dom),'sales_used':len(dom)}
    slowest=max(x['median_days_on_market'] for x in q5.values() if x['median_days_on_market'] is not None)
    fastest=min(x['median_days_on_market'] for x in q5.values() if x['median_days_on_market'] is not None)

    q6={}
    for campus,sales in sorted(campuses.items()):
        eligible=[r for r in sales if valid_price(r) and r['tax_annual_amount'] is not None and Decimal(0)<r['tax_annual_amount']<Decimal('.1')*r['sale_price']]
        tax=sum((r['tax_annual_amount'] for r in eligible),Decimal(0))
        price=sum((r['sale_price'] for r in eligible),Decimal(0))
        q6[campus]={'tax_sum':tax,'sale_price_sum':price,'sales_used':len(eligible),'tax_burden_percent':Fraction(tax)/Fraction(price)*100 if price else None}
    highest_tax=max(x['tax_burden_percent'] for x in q6.values() if x['tax_burden_percent'] is not None)
    lowest_tax=min(x['tax_burden_percent'] for x in q6.values() if x['tax_burden_percent'] is not None)

    out={'metadata':{'rows':len(rows),'price_scope_count':sum(valid_price(r) for r in rows),'precision':'Exact Fraction arithmetic for derived ratios; no intermediate rounding'},
         'Q1':{'city_medians':q1,'highest_median':q1_top,'winners':[k for k,v in q1.items() if v==q1_top]},
         'Q2':{'city_mean_median_and_gap_percent':q2,'largest_gap_percent':largest_gap,'cities':[k for k,v in q2.items() if v['gap_percent']==largest_gap]},
         'Q3':{'city_ranks_and_changes':q3,'cities_that_change_rank':[k for k,v in q3.items() if v['rank_change_positions']!=0]},
         'Q4':{'campus_medians_and_percent_change':q4,'largest_increase_percent':largest_increase,'largest_increase_campuses':[k for k,v in q4.items() if v['percent_change']==largest_increase],'decrease_campuses':[k for k,v in q4.items() if v['percent_change'] is not None and v['percent_change']<0]},
         'Q5':{'campus_median_days_and_sample_count':q5,'slowest_median_days':slowest,'slowest_campuses':[k for k,v in q5.items() if v['median_days_on_market']==slowest],'fastest_median_days':fastest,'fastest_campuses':[k for k,v in q5.items() if v['median_days_on_market']==fastest]},
         'Q6':{'campus_sums_counts_and_burden_percent':q6,'highest_burden_percent':highest_tax,'highest_campuses':[k for k,v in q6.items() if v['tax_burden_percent']==highest_tax],'lowest_burden_percent':lowest_tax,'lowest_campuses':[k for k,v in q6.items() if v['tax_burden_percent']==lowest_tax]}}
    def encode(obj):
        if isinstance(obj, Decimal): return str(obj)
        if isinstance(obj, Fraction): return str(obj.numerator) if obj.denominator == 1 else f'{obj.numerator}/{obj.denominator}'
        raise TypeError(type(obj).__name__)
    print(json.dumps(out,indent=2,default=encode))

if __name__=='__main__': main()
