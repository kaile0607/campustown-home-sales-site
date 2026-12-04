# College Town Home Sales

An interactive housing market dashboard for 35,442 recorded home sales in 18 college towns near 11 university campuses. The site is a static HTML, CSS, and JavaScript project published with GitHub Pages.

**Live website:** [kaile0607.github.io/campustown-home-sales-site](https://kaile0607.github.io/campustown-home-sales-site/)

## What the site includes

- An exploration dashboard with combined campus, city and state, year, bedroom, price, garage, and distance filters. Filters combine with AND logic and update summary statistics, the map, chart, and sortable city table.
- A shareable URL for exploration and question settings, plus a comparison of two cities or campus areas.
- Ten graded analysis questions. Q1–Q6 use their full, question-defined data scopes; Q7–Q10 have independent controls and update their answers and charts:
  - Q1 compares valid-price city medians; Q2 compares each city’s all-row mean and median; Q3 ranks city means with all rows and valid prices.
  - Q4 compares 2024–2025 median price changes by campus; Q5 compares campus days on market; Q6 compares campus property-tax burdens.
  - Q7 explores city prices by exact bedroom count; Q8 explores days on market in a selected price interval; Q9 counts sales by month for a selected city and year; Q10 reports campus distance for selected budget and bedroom conditions.
- Insights describing a documented price-quality issue and the project’s coding-agent workflow, followed by a Data and Methods section.
- Responsive layouts, light and dark themes, and a Leaflet map with a dark-mode treatment that leaves markers, popups, and map controls readable.

## Data and methods

The source is the College-town home sales dataset, version 1.0 (2026), collected in March 2026. City groups combine `city` and `state`; campus groups use `university`. Unless a question explicitly requires all rows, price statistics use the inclusive range $10,000–$5,000,000. Missing numerical values and dates are excluded from calculations that need them, not treated as zero. Days on market is `contract_date` minus `list_date`, using rows with both dates. Repeated addresses remain separate transactions; `listing_id` identifies a row.

See the website’s [Data and Methods section](https://kaile0607.github.io/campustown-home-sales-site/#data-methods-heading) and the [complete data description](docs/data_description_sheet.md) for scope details, missing-value rules, and known source limitations.

**Citation:** College-town home sales dataset, version 1.0 (2026). University of Illinois-Deloitte Foundation Center for Business Emerging Technologies. Data collected March 2026.

## Tools and libraries

- Semantic HTML, custom CSS, and native JavaScript ES modules provide the static site with no build system or backend.
- Charts use custom SVG and HTML renderers. Leaflet 1.9.4 is hosted in `assets/vendor/leaflet/` with its BSD 2-Clause license; map tiles are requested from the OpenStreetMap raster tile service with visible attribution.
- Inter is an open-source font hosted locally in `assets/fonts/`.
- Python’s standard library provides independent dataset verification scripts. Node.js’s built-in test runner executes the automated calculation, rendering, and interaction tests.
- GitHub Pages publishes the website from the repository root.

## Run locally

The page fetches its CSV and JavaScript modules, so serve the repository root over HTTP rather than opening `index.html` directly:

```sh
python3 -m http.server 8000
```

Then visit <http://localhost:8000>.

## Verify the project

Run the automated JavaScript regression and rendering tests with Node.js:

```sh
npm test
```

The independent Python reference scripts can be run separately:

```sh
python3 scripts/verify_q1_q6.py
python3 scripts/verify_q7_q10.py
python3 scripts/verify_exploration.py
python3 scripts/verify_map_distance_garage.py
python3 scripts/verify_comparison_table.py
python3 scripts/verify_insights.py
```

The site has no build step or backend. GitHub Pages publishes the repository files directly from the root. Coding-agent sessions and verification notes are recorded in [AGENT_LOG.md](AGENT_LOG.md).
