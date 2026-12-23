// SaaS Pricing & Tech Stack
// https://rapidapi.com/NirPeled/api/saas-pricing-tech-stack-api
// Usage: RAPIDAPI_KEY=YOUR_RAPIDAPI_KEY node examples/javascript/pricing-intel.mjs
const HOST = 'saas-pricing-tech-stack-api.p.rapidapi.com';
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

// Pricing tiers and tech stack. A bare domain works too, the pricing page is looked up for you.
const pricing = await call('/v1/pricing-intel/extract', { url: 'https://linear.app/pricing' });
const { site } = pricing;
console.log(site.domain, site.status, 'confidence', site.extractionConfidence);
for (const t of site.tiers) console.log(t.name, '|', t.priceText ?? 'no public price', '|', t.billingUnit);

// Tech stack only.
const tech = await call('/v1/pricing-intel/stack', { url: 'https://linear.app' });
console.log(tech.stack.techStack);
