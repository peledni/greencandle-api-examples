// ATS Jobs & Hiring Signals
// https://rapidapi.com/NirPeled/api/ats-jobs-hiring-signals
// Usage: RAPIDAPI_KEY=YOUR_RAPIDAPI_KEY node examples/javascript/ats-jobs.mjs
const HOST = 'ats-jobs-hiring-signals.p.rapidapi.com';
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

// Open engineering jobs at one company. board takes a careers page URL or ats:slug
// (greenhouse, lever, ashby, smartrecruiters). For the next page, pass nextOffset as offset.
const jobs = await call('/v1/ats/jobs', {
  board: 'greenhouse:stripe',
  keywords: 'engineer',
  workplaceType: 'remote,hybrid',
  limit: 10,
});
console.log(`${jobs.totalMatching} of ${jobs.totalOpenRoles} open roles match`);
for (const job of jobs.jobs) console.log(job.title, '|', job.location, '|', job.jobUrl);

// Hiring signals for the same board: role counts, velocity, department mix, new and closed roles.
// This one passes ats + slug, which is equivalent to board.
const hiring = await call('/v1/ats/signals', { ats: 'greenhouse', slug: 'stripe' });
console.log(hiring.signals);
