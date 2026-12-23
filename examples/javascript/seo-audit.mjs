// SEO, Sitemap & Robots.txt Auditor
// https://rapidapi.com/NirPeled/api/seo-sitemap-robots-txt-auditor-api
// Usage: RAPIDAPI_KEY=YOUR_RAPIDAPI_KEY node examples/javascript/seo-audit.mjs
const HOST = 'seo-sitemap-robots-txt-auditor-api.p.rapidapi.com';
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

// On-page audit with a 0-100 score and an issue list.
const audit = await call('/v1/seo/audit', { url: 'https://stripe.com/pricing' });
console.log(audit.finalUrl, audit.score, audit.grade);
for (const issue of audit.issues) console.log(`[${issue.severity}] ${issue.message}`);

// robots.txt rules and sitemap stats. Note this one takes a domain, not a url.
const report = await call('/v1/seo/sitemap', { domain: 'stripe.com' });
console.log('robots.txt:', report.robots?.found, '| sitemap:', report.sitemap?.url, '| URLs:', report.sitemap?.urlCount);
