export const DATA_URL = 'data/college_town_home_sales.csv';

// RFC 4180-style parser that preserves empty fields and quoted commas.
export function parseCSV(text) {
  const rows = []; let row = [], field = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') { row.push(field); field = ''; }
    else if (c === '\n') { row.push(field.replace(/\r$/, '')); rows.push(row); row = []; field = ''; }
    else field += c;
  }
  if (field.length || row.length) { row.push(field.replace(/\r$/, '')); rows.push(row); }
  const headers = rows.shift() || [];
  return rows.filter(r => r.length > 1).map(r => Object.fromEntries(headers.map((h, i) => [h, r[i] ?? ''])));
}

const numericFields = new Set(['latitude','longitude','miles_to_campus','sale_price','beds','baths','living_area_sqft','lot_size_sqft','year_built','stories','has_basement','has_garage','garage_spaces','has_cooling','has_heating','has_fireplace','tax_annual_amount','tax_assessed_value']);
export function parseRows(text) {
  return parseCSV(text).map(row => {
    for (const key of numericFields) row[key] = row[key] === '' ? null : Number(row[key]);
    return row;
  });
}
export async function loadSales(url = DATA_URL) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Dataset request failed (${response.status})`);
  return parseRows(await response.text());
}
