// SEC EDGAR Filings, Insider Trades & Form D Funding
// https://rapidapi.com/NirPeled/api/sec-edgar-filings-insider-trades-form-d-funding-api
// Usage: RAPIDAPI_KEY=YOUR_RAPIDAPI_KEY node examples/javascript/sec-edgar.mjs
const HOST = 'sec-edgar-filings-insider-trades-form-d-funding-api.p.rapidapi.com';
const KEY = process.env.RAPIDAPI_KEY;
if (!KEY) throw new Error('Set RAPIDAPI_KEY first');

async function call(path, params = {}) {
  const url = new URL(path, `https://${HOST}`);
  url.search = new URLSearchParams(params);
  const res = await fetch(url, {
    headers: { 'x-rapidapi-key': KEY, 'x-rapidapi-host': HOST },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}: ${await res.text()}`);
  return res.json();
}

// Company profile plus latest filings. Look up by ticker, cik, or q (company name).
const profile = await call('/v1/sec/company', { ticker: 'AAPL', limit: 5 });
console.log(profile.company.name, '| CIK', profile.company.cik, '|', profile.company.sicDescription);

// 8-Ks from the last 90 days, with item codes. from/to (YYYY-MM-DD) work instead of days.
const eightKs = await call('/v1/sec/filings', { ticker: 'AAPL', form: '8-K', days: 90 });
for (const f of eightKs.filings) console.log(f.filingDate, f.form, f.itemDescriptions, f.documentUrl);

// Form 4 insider trades with parsed owners and transactions.
const insider = await call('/v1/sec/insider', { ticker: 'NVDA', limit: 5 });
for (const f of insider.filings) {
  const owner = f.reportingOwners?.[0]?.name;
  for (const t of f.transactions ?? []) {
    console.log(t.transactionDate, owner, t.transactionDescription, t.shares, '@', t.pricePerShare);
  }
}

// Recent Form D raises matching "software", California and New York, without investment funds.
const raises = await call('/v1/sec/form-d', { q: 'software', state: 'CA,NY', days: 30, excludeFunds: true, limit: 10 });
for (const f of raises.filings) {
  console.log(f.filingDate, f.issuerName, '|', f.industryGroup, '| sold', f.totalAmountSold, 'of', f.totalOfferingAmount);
}
