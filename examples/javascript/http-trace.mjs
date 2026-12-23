// HTTP Redirect Chain & Header Tracer
// https://rapidapi.com/NirPeled/api/http-redirect-chain-header-tracer-api
// Usage: RAPIDAPI_KEY=YOUR_RAPIDAPI_KEY node examples/javascript/http-trace.mjs
const HOST = 'http-redirect-chain-header-tracer-api.p.rapidapi.com';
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

// Every redirect hop, up to 10. Use method=HEAD to skip response bodies.
const trace = await call('/v1/http/trace', { url: 'http://stripe.com', method: 'GET' });
for (const hop of trace.hops) console.log(hop.step, hop.status, `${hop.latencyMs}ms`, hop.url);
console.log('Stopped because:', trace.stopReason);

// Response headers with a security header score, caching info and CDN detection.
const result = await call('/v1/http/headers', { url: 'https://stripe.com' });
console.log('Score:', result.securityHeaderScore, '| CDN:', result.cdn.providers);
for (const c of result.security.checks) if (!c.ok) console.log(c.header, '-', c.recommendation);
