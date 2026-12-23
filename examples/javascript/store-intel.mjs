// Shopify & WooCommerce Store Intelligence
// https://rapidapi.com/NirPeled/api/shopify-woocommerce-store-intelligence
// Usage: RAPIDAPI_KEY=YOUR_RAPIDAPI_KEY node examples/javascript/store-intel.mjs
const HOST = 'shopify-woocommerce-store-intelligence.p.rapidapi.com';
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

// Full store profile. Add includeContacts=true for public business contacts (PRO and up).
const profile = await call('/v1/store/profile', { url: 'https://www.allbirds.com', includeProducts: true });
const { store } = profile;
console.log(store.storeName, '|', store.platform, '|', store.themeName);
console.log(`${store.catalogProductCount} products, median price ${store.priceMedian} ${store.currency}`);
console.log('Tech:', store.techStack);

// Platform, apps and pixels only. PRO and up: the free plan gets a 403 here.
const detected = await call('/v1/store/tech', { url: 'https://colourpop.com' });
console.log(detected.tech);
