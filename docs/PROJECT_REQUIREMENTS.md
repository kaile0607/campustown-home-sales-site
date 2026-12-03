# College Town Home Sales — Final Project Requirements

This is the working requirements record for Part 2. Keep it alongside the data description sheet for future implementation sessions.

## Data analysis rules

- Valid sale prices are $10,000 to $5,000,000 inclusive, unless a question explicitly requires all rows.
- Campus area means the `university` column. City means `city` and `state` together.
- Days on market is `contract_date` minus `list_date`, in days. Use only rows with both dates.
- Year and month come from `sale_date`. Use the median unless a question asks for the mean.
- Never remove rows because they share a street address. `listing_id` is the key.
- Report every tied city or campus area. Range endpoints are inclusive.
- Do not modify any of the five original dataset files.

## Ten graded questions

Each question needs its own Q1–Q10 section, an exact numerical written answer, and a chart. Use at least three chart types.

1. **Q1:** Identify the city with the highest median sale price and show every city's median.
2. **Q2:** Using all rows, find the city whose mean is furthest above its median as a percent of its median. Show every city's mean and median. Explain the largest gap in one or two sentences. Gap = `(mean − median) / median`.
3. **Q3:** Rank city mean prices using all rows and using only valid-price sales. Identify rank changes and positions changed; rank 1 is highest.
4. **Q4:** For each campus area, calculate median sale-price percent change from 2024 to 2025. Identify the largest increase and all decreases.
5. **Q5:** For each campus, calculate median days on market. Identify the slowest and fastest campus.
6. **Q6:** For each campus, calculate `sum(tax_annual_amount) / sum(sale_price)` as a percent. Include only valid-price rows with tax greater than zero and less than 10% of sale price. Identify highest and lowest burdens.
7. **Q7:** For a selected bedroom count, show every city's median sale price and sale count, and identify the lowest median.
8. **Q8:** For a selected arbitrary price interval, show every city's median days on market and sample count, and identify the shortest median.
9. **Q9:** For a selected city and year, show monthly sale counts January–December using all rows with a sale date; identify the busiest month.
10. **Q10:** For a selected campus, maximum budget, and minimum bedrooms, report median campus distance and qualifying sale count.

Q1–Q6 always use the full applicable dataset, unaffected by visitor filters. Q7–Q10 update written results and charts with their inputs. Q7, Q8, and Q10 retain the valid-price scope. Q9 uses all dated rows.

## Interactive features

1. Filters for campus or city, year, bedroom count, and price range, with automatically updated summary statistics.
2. Interactive map with selectable campus or city locations that filter related charts and statistics; city markers may use median coordinates.
3. One range filter for living area, distance to campus, or year built, with synchronized draggable slider and minimum/maximum number inputs.
4. Garage, basement, or fireplace filter with Any, Yes, No, and Unknown choices. Missing is not No.
5. Shareable URL filter state that restores when opened.
6. Side-by-side comparison of two cities or campus areas with medians and sales counts.
7. Results table with sortable columns.
8. Responsive desktop, tablet, and mobile layout without horizontal scrolling on phones.
9. Light/dark mode, including legible charts, maps, and controls.
10. Data and methods explanation covering calculation rules, missing values, and dataset citation.

## Insights

- **P1 Data quality:** Write approximately 150–300 words on one of the five data-quality problems in the data description sheet, how it was handled, and its numerical impact. Include a chart or table.
- **P2 Coding agent experience:** Reserve approximately 150–300 words comparing coding-agent work with pandas or SQL in a Jupyter notebook. Complete later using the student's actual project experience.

## Design and delivery

- Use a free open-source font, consistent color palette, clear spacing, and highlight each answer's city or campus.
- Controls need hover and keyboard focus states. Sort headers need icons and direction indicators.
- Charts need titles, axis labels, formatted numbers, readable labels, and useful tooltips.
- Include loading and no-matching-sales states, a real page title, and no placeholder content.
- Complete at least three separate design improvement rounds after the first working version; each round has its own commit or pull request.
- Keep GitHub Pages compatibility and the repository public; keep the website URL in the About section.
- Work in small stages and separate commits/pull requests. Update README to describe the finished project and record coding-agent sessions in AGENT_LOG.md.

## Scope of the foundation round

The foundation round establishes reusable data, filter, statistics, and chart modules and the independent Q1–Q6 verification script. It does not implement Q1–Q10 website sections or the additional interactive features.
