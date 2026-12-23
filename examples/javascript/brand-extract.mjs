// Company Brand, Logo & Social Links Extractor
// https://rapidapi.com/NirPeled/api/company-brand-logo-social-links-extractor-api
// Usage: RAPIDAPI_KEY=YOUR_RAPIDAPI_KEY node examples/javascript/brand-extract.mjs
const HOST = 'company-brand-logo-social-links-extractor-api.p.rapidapi.com';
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

// Name, logo, colors, social profiles and key pages. Add refresh=true to bypass the cache.
const brand = await call('/v1/brand/extract', { domain: 'stripe.com' });
console.log(brand.name, '|', brand.logo?.url, '|', brand.colors?.palette);
for (const [network, profiles] of Object.entries(brand.social ?? {})) {
  for (const p of profiles) console.log(network, p.url);
}
console.log(brand.pages);
