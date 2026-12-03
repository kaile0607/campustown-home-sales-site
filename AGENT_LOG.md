# Agent log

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
