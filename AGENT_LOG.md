# Agent log

## 2026-12-03: Add global exploration filters and summary statistics

- **Asked:** "Pull the latest main branch first. Read AGENTS.md, docs/data_description_sheet.md, and docs/PROJECT_REQUIREMENTS.md. Q1–Q10 are merged. Transform the original Part 1 overview into a dedicated interactive exploration section with campus, city/state, sale year, exact bedrooms, and arbitrary min/max price filters. Include categorical All choices, inclusive $10,000–$5,000,000 price scope, AND semantics, live matching count, median price, days on market, distance to campus and represented counts, accurate samples for missing dates/values, filtered median chart, reset, and friendly invalid/empty states. Keep Q1–Q10 independent, create reusable centralized filter state for later extension, test each filter and combinations/bounds/missing/empty against Python, add filter/render tests, run all Q1–Q10 regressions, attempt browser testing, preserve Pages and source data, and use a new branch without merging."
- **Agent produced:** Updated latest main and reread all required docs, created `codex/global-exploration-filters`, converted the former Part 1 overview into an explicitly scoped exploration section, added populated campus/city/year/bedroom selects and arbitrary price inputs, matching/reset behavior, statistics and filtered city median chart. Added reusable centralized exploration state and AND filtering in `filters.js`, summary calculation in `stats.js`, plus independent Python references and Node tests.
- **Checked or changed:** Python parity cases cover each filter alone, a multi-filter selection, city/campus mismatch, valid price endpoints, out-of-scope clamping, empty and reversed ranges. JS results match Python for all tested counts, medians, date/distance samples, and represented locations. Default full valid-price view: 35,371 sales, median price $410,000, median days 11.0 (28,028 rows with both dates), median distance 3.4 mi (35,371 rows), 18 cities and 11 campuses. Combined University of Florida + Gainesville + 2024 + 3 beds + $100,000–$500,000: 858 sales, $310,000 median price, 21-day median (681 dated rows), 3.9 mi median, 1 city/1 campus. `npm run test:exploration`, `npm run test:questions`, and `npm run test:interactive` passed; Python verification and compilation, JavaScript syntax and `git diff --check` passed. Chromium over HTTP timed out after 12 seconds in this environment; automated filtering and chart-rendering tests passed. Original datasets are unchanged.

## 2026-12-03: Implement interactive Q7–Q10

- **Asked:** "Pull the latest main branch first. Read AGENTS.md, docs/data_description_sheet.md, and docs/PROJECT_REQUIREMENTS.md before making any changes. Q1 through Q6 have been implemented, merged, and their chart-rendering bug has been fixed. For this implementation round, focus on Q7 through Q10 according to the final project requirements. Give each question an independent section, controls, dynamic answer, chart, and results table where appropriate. Q7 filters exactly by selected bedroom count and valid price; Q8 accepts arbitrary inclusive prices, clamps to valid scope and uses only rows with both dates; Q9 counts every dated row by selected city/year and month; Q10 filters campus, max budget, and min beds and reports matching and distance-used counts. Include all ties, missing and empty states, exact internal results and formatted display. Test multiple inputs, bounds, out-of-scope prices, missing fields, ties, and empty/invalid cases against an independent Python verifier. Add renderer/interaction tests, rerun Q1–Q6 regression, attempt browser testing, document results, preserve data, and work on a new branch without merging."
- **Agent produced:** Pulled latest main and reread all requested guidance, created `codex/q7-q10-interactive`, implemented independent Q7–Q10 controls, dynamic answers, charts and tables, added a Python reference script and Node rendering/interaction tests, and added styling while preserving the existing questions and filters.
- **Checked or changed:** Q7 exact bedrooms (all cities shown; no-sales rows labeled), Q8 arbitrary inclusive bounds intersected with the valid price interval and missing dates excluded, Q9 all dated sales split into all 12 months, and Q10 budget/bedroom conditions with separate matched/usable distance counts. Python and JS test cases cover Q7 beds 2/4/6/99; Q8 $100k–$200k, $250k–$600k, out-of-scope $0–$1k, and reversed bounds; Q9 Madison 2024, Athens 2025, and Davis 2023; Q10 four campus/budget/bedroom combinations. All 300 applicable JS/Python comparison values matched within 1e-7. Sample outputs: Q7 at 4 beds, Urbana, IL lowest ($270,000; 263 sales); Q8 $100k–$200k, West Lafayette shortest (3.0 days; 15 sales); Q9 Madison, WI in 2024 peaks in August (195 sales); Q10 UC Davis, max $500,000, at least 3 beds has 19 matches and a 2.0-mile median (19 distances used). `npm run test:interactive`, `npm run test:questions`, both Python scripts, Python compilation, and `git diff --check` passed. Boundary fixtures verify $10k/$5m inclusion, $9,999/$5,000,001 exclusion, missing date exclusion, and missing distance not treated as zero. Chromium was attempted over HTTP but timed out after 15 seconds, so interactive visual browser testing could not be completed.

## 2026-12-03: Fix Q1–Q6 chart rendering failure

- **Asked:** "Pull the latest main branch first. Read AGENTS.md, docs/data_description_sheet.md, and docs/PROJECT_REQUIREMENTS.md. After merging the Q1–Q6 implementation, the GitHub Pages deployment succeeded, but the Q1–Q6 sections failed to render. Chrome reported `TypeError: format is not a function` in `horizontalBars`. Investigate the argument/call sites, fix the underlying error, inspect other renderers, ensure six answers/charts/tables render, compare all results to Python, confirm independence from city filter, attempt browser tests or add automated actual-renderer tests, optionally fix favicon, update this log, preserve dataset and dashboard, and do not implement Q7–Q10. Work on a new branch and do not merge main."
- **Agent produced:** Pulled merged `main`, reread all required docs, and created `codex/fix-question-renderers`. Root cause: Q1 passed the `Intl.NumberFormat` instance `money` as the `format` callback, while `horizontalBars` calls `format(value)`; Q5/Q6 correctly pass functions. Q1 now passes `value => money.format(value)`. Reviewed the other chart functions and their call sites; grouped bars use `money.format` directly, rank and diverging charts use internal formatters, and Q5/Q6 callbacks are valid. Added a locally hosted SVG favicon and Node rendering test that exercises the actual six-section render path.
- **Checked or changed:** `npm run test:questions` passed: six Q sections, SVGs, result tables, answer text, no error state, and identical output after changing a simulated city-filter value. Every value matched the independent Python output (Q1 18 medians, Q2 36 means/medians, Q3 36 ranks, Q4 33 campus medians/changes, Q5 22 medians/counts, Q6 44 sums/counts/ratios; tolerance <1e-7 for floating point versus exact fractions). Python reference script ran; JavaScript module and Python syntax checks and `git diff --check` passed. Chromium was attempted twice against HTTP but timed out (20–25 seconds) in this environment; automated renderer tests were added as fallback. No original data files changed.

## 2026-12-03: Implement Q1–Q6 analysis sections

- **Asked:** "Pull the latest main branch first. Read AGENTS.md, docs/data_description_sheet.md, and docs/PROJECT_REQUIREMENTS.md. The Part 2 foundation has been merged. For this implementation round, implement graded questions Q1 through Q6 on the website. Give each question its own section with exact written results and chart; use the specified price/date scopes; keep these results independent of visitor filters; reuse shared calculations; compare all JavaScript results to the independent Python script; preserve Part 1 and Pages compatibility; do not edit original datasets; test browser behavior if available; do not implement Q7–Q10 or other remaining features; work on a new branch, not main."
- **Agent produced:** Updated from `origin/main` (including the merged foundation), created `codex/q1-q6-sections`, added six full-dataset question sections with written results, charts, complete result tables, per-question scope notes, and highlights. Q2's evidence-based explanation calculates the number of Athens sales above $5 million from the data. Existing city filtering remains scoped to Part 1. Added responsive chart and table styling.
- **Checked or changed:** Compared every result against `scripts/verify_q1_q6.py`: Q1 all 18 city medians; Q2 all 18 means and medians; Q3 all 36 ranks; Q4 all 11 campuses' 2024/2025 medians and changes; Q5 all 11 campus medians and counts; Q6 all 11 campus sums, counts, and ratios. All comparisons passed (numeric tolerance < 1e-7 for JS floating point vs exact Python fractions). Confirmed data-based Q2 evidence: Athens has 4 sales over $5,000,000 totaling $104,647,500. JavaScript and Python syntax checks and `git diff --check` passed; dataset files are unchanged. Headless Chromium was attempted over HTTP but timed out after 25 seconds in this environment; browser rendering and live filter interaction could not be confirmed here.

## 2026-12-03: Part 2 foundation refactor

- **Asked:** "Your proposed architecture and implementation plan look good. Let's begin the implementation in small stages. For this round, focus only on establishing the foundation for the final project. Pull the latest main branch and read AGENTS.md and docs/data_description_sheet.md again before making changes. Save the final project requirements from my previous prompt in docs/PROJECT_REQUIREMENTS.md. Refactor the existing Part 1 website into a maintainable structure with separate HTML, CSS, and JavaScript files. Organize the JavaScript into appropriate modules for data loading, filtering, statistics, and chart rendering. Preserve the existing Part 1 website's appearance and functionality as much as possible during this refactoring. Implement reusable calculation functions for valid price filtering from $10,000 to $5,000,000 inclusive; all rows; city and state grouping; university grouping; means, medians, counts, percentage changes; days on market; sale year/month; missing numeric values; and ties. Update Part 1 to the valid price scope and describe counts accurately. Create and run an independent Python or SQL Q1–Q6 verification script, including the valid-price filter for Q5 and required date filter, without rounding intermediate calculations. Keep GitHub Pages compatibility and do not modify the five original data files. Update this log. Do not implement the Q1–Q10 website sections or other interactive features yet. Test changes and summarize files, functions, numerical results, tests, and limitations. Do not merge into main; I want to review changes first."
- **Agent produced:** Pulled current `main`, created branch `codex/part2-foundation`, recorded the final-project requirements, split the site into separate CSS and ES modules for data loading, filtering, statistics, charts, and app startup, updated Part 1's valid-price range and statistic labels, and added an independent Q1–Q6 Python reference script.
- **Checked or changed:** Re-read AGENTS.md and docs/data_description_sheet.md before edits. Ran `scripts/verify_q1_q6.py`; it reports 35,442 rows and 35,371 valid-price rows. Derived ratios use exact rational arithmetic (no intermediate rounding). Q1 leader is Davis, CA ($889,000). Q2 largest gap is Athens, GA (32.804566…%). Q3 rank changes: Athens 9→11, Madison 10→9, State College 11→10. Q4 largest increase: University of Illinois Urbana-Champaign (7.551020…%); decreases: UNC-Chapel Hill and UC Davis. Q5 slowest: University of Georgia (27 days); fastest tie: UIUC, Michigan, Virginia, Wisconsin-Madison (7 days). Q6 highest burden: UIUC (1.929789…%); lowest: Purdue (0.630093…%). Script output includes full per-city/per-campus tables. Dataset files were not edited.

Add a dated entry each time you work with your AI coding agent, with the newest entry at the bottom. Each entry records what you asked the agent, what it produced, and what you checked or changed. Paste your key prompts in exactly as you typed them. Include at least one time the agent got something wrong, and how you caught it.

Copy this outline for each entry:

```markdown
## YYYY-MM-DD: What you worked on

- **Asked:** "Paste your prompt here."
- **Agent produced:** What it made or changed.
- **Checked or changed:** How you checked it, and what you fixed.
```

## 2026-11-10: College-town housing dashboard

- **Asked:** "Read AGENTS.md and docs/data_description_sheet.md first.\
\
I'm working on Part 1 of my college-town home sales website assignment. Build a clean, modern, responsive housing dashboard using the provided dataset.\
\
Requirements:\
1\. Replace the placeholder index.html page.\
2\. Display total home sales and median sale prices.\
3\. Create a bar chart comparing median sale prices across cities.\
4\. Add a dropdown to filter the dashboard by city.\
5\. Calculate all statistics from the actual dataset, not invented numbers.\
6\. Exclude sales below $10,000 from price statistics and explain this rule on the website.\
7\. Use HTML, CSS, and JavaScript compatible with the existing GitHub Pages workflow.\
8\. Do not modify the original dataset files in data/.\
9\. Document this session in AGENT_LOG.md.\
\
Implement the changes and test the website. Summarize what you changed. Do not merge directly into main; I want to review the changes first."
- **Agent produced:** Replaced the placeholder with a responsive dashboard. It loads the canonical CSV in the browser, computes sales counts and city and overall medians, and renders a city filter and median-price bar chart. It explains the $10,000 price cutoff.
- **Checked or changed:** Read both required project documents and confirmed the CSV header. Independently calculated 35,442 total sales, 35,402 sales at or above $10,000, 18 cities, and an overall median of $410,000; the page JavaScript parses successfully. The dataset description uses a $1,000 floor for its published medians, while this page follows the assignment’s $10,000 threshold. No dataset file was edited. The dashboard has not yet been checked in a browser.

## 2026-12-03: Add map, distance, and garage exploration filters

- **Asked:** "Pull the latest main branch first. Read AGENTS.md, docs/data_description_sheet.md, and docs/PROJECT_REQUIREMENTS.md.

Q1 through Q10 and the global exploration filters have been implemented and merged.

For this round, implement three additional required features: the interactive map filter, synchronized range slider and number inputs, and home feature filter.

Reuse the existing centralized exploration filter state and filtering functions.

## Feature 1: Interactive map filter

- Add an interactive map of the United States to the exploration section.
- Display all 18 city locations using the median valid latitude and longitude of each city's sales.
- Group cities using city and state together.
- Use Leaflet or another suitable free, open-source mapping library compatible with GitHub Pages.
- Do not require paid services, API keys, or a backend.
- Include appropriate map attribution.
- Clicking a city marker must select that city in the existing exploration filter and automatically update the related summary statistics and charts.
- Keep the map selection and city dropdown synchronized in both directions.
- If an existing campus selection conflicts with the city selected on the map, update the campus selection appropriately and make the resulting filter state clear.
- Clearly highlight the selected city.
- Include informative marker popups with city names and relevant housing statistics. Clearly state the scope of any displayed statistics.
- Preserve the ability to select another city even when filters are active.
- Ensure Reset filters clears the map selection.
- Handle missing coordinates gracefully.
- Make the map responsive and suitable for the future dark mode implementation.

## Feature 2: Distance range slider with synchronized number inputs

- Add a distance-to-campus range filter using miles_to_campus.
- Include a draggable dual-handle range slider for the minimum and maximum distance.
- Include separate numeric minimum and maximum input fields.
- Keep the slider and numeric inputs synchronized in both directions.
- Allow visitors to enter precise decimal values.
- Derive sensible slider bounds from the dataset and inspect any unusual distance values before choosing the bounds.
- Do not silently exclude valid distance observations through arbitrary slider limits.
- Include both endpoints of the selected range.
- Apply the distance filter together with all existing exploration filters using AND logic.
- Missing distance values must not be interpreted as zero.
- When the distance filter is inactive, retain otherwise qualifying rows with missing distances. When an explicit distance range is active, exclude rows without usable distances.
- Handle invalid ranges gracefully.
- Update the exploration statistics and charts automatically.
- Ensure Reset filters restores the default inactive distance filter.
- Clearly label the units in miles.
- Use noUiSlider or another suitable free, open-source library if useful.

## Feature 3: Home feature filter

- Inspect the dataset description and actual values for the garage field.
- Implement a garage filter with four options: Any, Yes, No, and Unknown.
- Correctly distinguish explicit Yes values, explicit No values, and missing or unknown values according to the dataset's encoding.
- Do not treat blank values as No.
- Apply the garage filter together with all existing exploration filters using AND logic.
- Automatically update the exploration statistics and charts when the garage filter changes.
- Reset filters must restore Any.

## General requirements

- Reuse the existing exploration filter state rather than introducing separate competing filter systems.
- Preserve all existing global filters and summary statistics.
- Preserve the independent behavior of Q1 through Q10. Exploration controls must not alter their answers.
- Maintain the existing visual style and responsive layout.
- Include descriptive labels, helpful instructions, and friendly empty-result messages.
- Maintain compatibility with the existing GitHub Pages publishing workflow.
- Do not modify any original dataset files.

## Testing and verification

- Independently verify representative map-selected city results against Python or SQL.
- Test slider-to-input and input-to-slider synchronization.
- Test inclusive distance boundaries and missing distances.
- Test all four garage filter options against actual dataset values.
- Report the number of Yes, No, and Unknown garage records within the valid-price scope.
- Verify representative combinations of city, year, bedroom count, price, distance, and garage filters against Python.
- Test reset behavior and conflicting filter selections.
- Add automated tests for the actual filter state and rendering paths.
- Run all existing Q1–Q10 and exploration regression tests.
- Attempt real browser interaction testing if supported. Clearly report any limitations.
- Update AGENT_LOG.md with the changes and verification results.

Do not implement shareable URL filters, side-by-side comparisons, sortable tables, insights, or the dedicated design improvement rounds yet.

Work on a new branch and do not merge directly into main.

When finished, summarize the implemented features, libraries used, sample numerical results, data handling decisions, tests performed, and any limitations."
- **Agent produced:** Updated latest `main`, reread the required project guidance, and created branch `codex/map-distance-garage-filters`. Added a Leaflet map to the exploration section, showing city/state markers at dataset-derived median coordinates, popups with clearly scoped counts and prices, selection highlighting, map/dropdown synchronization, and city/campus conflict resolution. Added a dataset-bounded dual distance slider with precise decimal inputs and shared state, plus Any/Yes/No/Unknown garage filtering. Added Python reference output and automated tests for the map rendering path, filters, controls, and reset behavior.
- **Checked or changed:** The independent Python verifier reads all 35,442 rows and finds 35,371 valid-price sales, 18 cities, and observed distance bounds of 0.2–15.1 miles. Within valid-price rows, garage counts are 25,435 Yes, 9,936 No, and 0 Unknown. Example city results: Davis has 941 valid-price sales and a 2.0-mile median distance; Gainesville has 5,467 sales and a 4.3-mile median distance. A combined Gainesville 2024, 3-bedroom, $100,000–$500,000, 2–5-mile, garage-Yes selection matches Python at 259 sales with 3.8-mile median distance. `npm test` passed all existing Q1–Q10 and exploration regressions, plus seven new tests exercising actual Leaflet and control renderers, slider/input synchronization, inclusive distances, missing coordinates/distances, unknown garage values, city/campus conflicts, reset, and representative Python parity. JavaScript/Python syntax checks and `git diff --check` passed. Chromium loaded the site and verified dropdown, decimal distance, garage, reset, and unchanged Q1–Q10 content. The environment blocks access to unpkg.com (HTTP 403), so Leaflet did not load in Chromium and live map tile/marker interaction could not be verified there; the actual map renderer and marker callback were exercised in automated tests with a Leaflet API test double. No original dataset files were changed."
