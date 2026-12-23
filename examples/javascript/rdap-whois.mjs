// WHOIS, RDAP & Domain Lifecycle
// https://rapidapi.com/NirPeled/api/whois-rdap-domain-lifecycle-api
// Usage: RAPIDAPI_KEY=YOUR_RAPIDAPI_KEY node examples/javascript/rdap-whois.mjs
const HOST = 'whois-rdap-domain-lifecycle-api.p.rapidapi.com';
const KEY = process.env.RAPIDAPI_KEY;
if (!KEY) throw new Error('Set RAPIDAPI_KEY first');

async function call(path, { params = {}, body } = {}) {
  const url = new URL(path, `https://${HOST}`);
  url.search = new URLSearchParams(params);
  const res = await fetch(url, {
    method: body ? 'POST' : 'GET',
    headers: {
      'x-rapidapi-key': KEY,
      'x-rapidapi-host': HOST,
      ...(body && { 'content-type': 'application/json' }),
    },
    body: body && JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}: ${await res.text()}`);
  return res.json();
}

// Registrar, dates, status codes, nameservers and DNSSEC for one domain.
const reg = await call('/v1/rdap/domain', { params: { domain: 'stripe.com' } });
console.log(reg.domain, '|', reg.registrar?.name, '| created', reg.dates?.created);
console.log(`expires ${reg.dates?.expires} (${reg.daysUntilExpiry} days)`);

// Up to 15 domains per call. A bad domain gets its own error, the rest still come back.
const batch = await call('/v1/rdap/batch', {
  body: { domains: ['stripe.com', 'github.com'] },
});
for (const r of batch.results) {
  console.log(r.input, r.ok ? `${r.data.daysUntilExpiry} days left` : r.error.message);
}
