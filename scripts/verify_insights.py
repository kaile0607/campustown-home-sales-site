#!/usr/bin/env python3
"""Independent reference calculations for the P1 extreme-price insight."""

import csv
import json
from collections import defaultdict
from decimal import Decimal
from fractions import Fraction
from pathlib import Path
from statistics import median


ROOT = Path(__file__).resolve().parents[1]
MIN_PRICE = Decimal("10000")
MAX_PRICE = Decimal("5000000")


with (ROOT / "data/college_town_home_sales.csv").open(
    newline="", encoding="utf-8"
) as source:
    rows = list(csv.DictReader(source))

for row in rows:
    row["sale_price"] = Decimal(row["sale_price"])

valid_rows = [row for row in rows if MIN_PRICE <= row["sale_price"] <= MAX_PRICE]
below_minimum = [row for row in rows if row["sale_price"] < MIN_PRICE]
above_maximum = [row for row in rows if row["sale_price"] > MAX_PRICE]


def athens_rows(source_rows):
    return [
        row
        for row in source_rows
        if row["city"] == "Athens" and row["state"] == "GA"
    ]


def summarize(source_rows):
    prices = [row["sale_price"] for row in source_rows]
    return {
        "sales": len(prices),
        "mean": sum(prices, Decimal(0)) / len(prices),
        "median": median(prices),
    }


def mean_rank(source_rows, target="Athens, GA"):
    by_city = defaultdict(list)
    for row in source_rows:
        by_city[f'{row["city"]}, {row["state"]}'].append(row["sale_price"])
    means = {
        city: sum((Fraction(price) for price in prices), Fraction(0)) / len(prices)
        for city, prices in by_city.items()
    }
    ranked = sorted(means, key=lambda city: (-means[city], city))
    return ranked.index(target) + 1, len(ranked)


athens_all = athens_rows(rows)
athens_valid = athens_rows(valid_rows)
athens_high_outliers = [row for row in athens_all if row["sale_price"] > MAX_PRICE]

result = {
    "total_rows": len(rows),
    "valid_price_rows": len(valid_rows),
    "outside_valid_price_rows": len(rows) - len(valid_rows),
    "below_10000": {
        "count": len(below_minimum),
        "minimum": min(row["sale_price"] for row in below_minimum),
    },
    "above_5000000": {
        "count": len(above_maximum),
        "maximum": max(row["sale_price"] for row in above_maximum),
    },
    "athens_sales_over_5000000": {
        "count": len(athens_high_outliers),
        "combined_price": sum(
            (row["sale_price"] for row in athens_high_outliers), Decimal(0)
        ),
        "prices": sorted(row["sale_price"] for row in athens_high_outliers),
    },
    "athens_all_rows": summarize(athens_all),
    "athens_valid_price_rows": summarize(athens_valid),
    "athens_mean_rank_all_rows": mean_rank(rows),
    "athens_mean_rank_valid_prices": mean_rank(valid_rows),
}

print(json.dumps(result, indent=2, default=str))
