const currencyFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency', currency: 'USD', maximumFractionDigits: 0
});
// Visitor-entered amounts are controls, not calculated statistics: retain their
// meaningful decimal precision instead of applying the whole-dollar display rule.
const enteredCurrencyFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency', currency: 'USD', maximumFractionDigits: 20
});
const countFormatter = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
const oneDecimalFormatter = new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 });
const distanceFormatter = new Intl.NumberFormat('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const percentOneFormatter = new Intl.NumberFormat('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const percentTwoFormatter = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const campusLabels = new Map([
  ['Purdue University', 'Purdue'],
  ['The Pennsylvania State University', 'Penn State'],
  ['The University of Iowa', 'Iowa'],
  ['The University of North Carolina at Chapel Hill', 'UNC Chapel Hill'],
  ['University of California, Davis', 'UC Davis'],
  ['University of Florida', 'Florida'],
  ['University of Georgia', 'Georgia'],
  ['University of Illinois Urbana-Champaign', 'Illinois Urbana-Champaign'],
  ['University of Michigan', 'Michigan'],
  ['University of Virginia', 'Virginia'],
  ['University of Wisconsin-Madison', 'Wisconsin-Madison']
]);

export const formatCurrency = value => currencyFormatter.format(value);
export const formatEnteredCurrency = value => enteredCurrencyFormatter.format(value);
export const formatCount = value => countFormatter.format(value);
export const formatPercent = (value, digits = 1) => `${(digits === 2 ? percentTwoFormatter : percentOneFormatter).format(value)}%`;
export const formatDays = value => `${oneDecimalFormatter.format(value)} days`;
export const formatMiles = value => `${distanceFormatter.format(value)} mi`;
export const formatNumber1 = value => distanceFormatter.format(value);
export const shortCampusLabel = campus => campusLabels.get(campus) || campus;
export const formatRank = value => countFormatter.format(value);
