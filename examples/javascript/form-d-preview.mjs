// Free Form D preview. No key, no RapidAPI account.
// Usage: node examples/javascript/form-d-preview.mjs
const BASE = 'https://income-api.nir-greencandle.workers.dev/v1/feeds/form-d';

async function get(path) {
  const res = await fetch(BASE + path);
  if (!res.ok) throw new Error(`HTTP ${res.status}: ${await res.text()}`);
  return res;
}

const manifest = await (await get('/manifest')).json();
console.log(`${manifest.filingCount} filings, ${manifest.dateRange.from} to ${manifest.dateRange.to}`);

const sample = await (await get('/sample')).json();
for (const f of sample.filings) console.log(f.filingDate, f.issuerName, '|', f.industryGroup, '|', f.totalAmountSold);

const csv = await (await get('/sample?format=csv')).text();
console.log('CSV columns:', csv.split('\n')[0]);
