// Domain, DNS & Email Security
// https://rapidapi.com/NirPeled/api/domain-dns-email-security-api
// Usage: RAPIDAPI_KEY=YOUR_RAPIDAPI_KEY node examples/javascript/domain-intel.mjs
const HOST = 'domain-dns-email-security-api.p.rapidapi.com';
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

// DNS records, SPF/DKIM/DMARC and web posture for one domain.
const result = await call('/v1/domain-intel/analyze', { params: { domain: 'stripe.com' } });
const { profile } = result;
console.log(profile.domain, 'email score', profile.emailSecurityScore, profile.email.grade);
console.log('DMARC policy:', profile.email.dmarc.policy, '| mail:', profile.dns.mailProvider);
for (const issue of profile.issues) console.log(`[${issue.severity}] ${issue.message}`);

// Up to 20 domains per call. Unparseable input comes back in "invalid".
const batch = await call('/v1/domain-intel/batch', {
  body: { domains: ['stripe.com', 'github.com'] },
});
for (const { domain, profile: p } of batch.results) console.log(domain, p?.emailSecurityScore);
console.log('Invalid:', batch.invalid);
