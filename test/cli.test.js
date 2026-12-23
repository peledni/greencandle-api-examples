import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { apis, buildRequest, commands, helpText, main, parseArgs, summarize, UsageError } from '../cli/lib.js';

const fixtures = JSON.parse(readFileSync(new URL('./fixtures.json', import.meta.url), 'utf8'));
const urlFor = (...argv) => buildRequest(parseArgs(argv)).url;

async function runCli(argv, { env = { RAPIDAPI_KEY: 'test-key' }, respond } = {}) {
  const calls = [];
  const out = [];
  const err = [];
  const fetch = async (url, init) => {
    calls.push({ url, ...init });
    return respond(url, init);
  };
  const code = await main(argv, { env, fetch, out: (s) => out.push(s), err: (s) => err.push(s) });
  return { code, calls, out: out.join('\n'), err: err.join('\n') };
}

test('builds URLs on the right gateway host', () => {
  assert.equal(urlFor('rdap', 'stripe.com'), 'https://whois-rdap-domain-lifecycle-api.p.rapidapi.com/v1/rdap/domain?domain=stripe.com');
  assert.equal(
    urlFor('seo', 'https://example.com/?a=1&b=2'),
    'https://seo-sitemap-robots-txt-auditor-api.p.rapidapi.com/v1/seo/audit?url=https%3A%2F%2Fexample.com%2F%3Fa%3D1%26b%3D2',
  );
  assert.match(urlFor('store', 'https://some-store.com', '--include-products'), /\/v1\/store\/profile\?url=.*&includeProducts=true$/);
});

test('numeric SEC lookups go out as cik, the rest as ticker', () => {
  assert.match(urlFor('sec', '320193'), /\?cik=320193$/);
  assert.match(urlFor('sec', 'BRK.B'), /\?ticker=BRK\.B$/);
  assert.match(urlFor('sec', '--q', 'Apple Inc'), /\?q=Apple\+Inc$/);
});

test('ATS boards can be given as board or as ats + slug', () => {
  assert.match(urlFor('jobs', 'greenhouse:stripe'), /\?board=greenhouse%3Astripe$/);
  assert.match(urlFor('jobs', '--ats', 'lever', '--slug', 'acme'), /\?ats=lever&slug=acme$/);
  assert.throws(() => urlFor('jobs', '--ats', 'lever'), /needs a board, or --ats and --slug/);
});

test('option forms', () => {
  assert.deepEqual(parseArgs(['form-d', '--limit=5', '--no-details', '--exclude-funds']).params, { limit: 5, details: false, excludeFunds: true });
  assert.equal(parseArgs(['--timeout', '5', '--json', 'rdap', 'x.com']).command, 'rdap');
  assert.deepEqual(parseArgs(['form-d', '--', '--odd search']).args, ['--odd search']);
});

test('rejects bad input', () => {
  const cases = [
    [['nope'], /Unknown command/],
    [['constructor'], /Unknown command/],
    [['rdap'], /needs a domain/],
    [['rdap', 'a.com', 'b.com'], /takes one domain/],
    [['rdap', 'a.com', '--limit', '5'], /Unknown option --limit/],
    [['form-d', '--limit', '51'], /between 1 and 50/],
    [['form-d', '--limit', '1.5'], /whole number/],
    [['form-d', '--state'], /needs a value/],
    [['form-d', '--state', '--json'], /needs a value/],
    [['trace', 'x.com', '--method', 'POST'], /one of: GET, HEAD/],
    [['rdap-batch', ...Array(16).fill('a.com')], /at most 15/],
    [['domain-batch', ...Array(21).fill('a.com')], /at most 20/],
  ];
  for (const [argv, pattern] of cases) {
    assert.throws(() => urlFor(...argv), (e) => e instanceof UsageError && pattern.test(e.message), argv.join(' '));
  }
});

test('sends both RapidAPI headers', async () => {
  const r = await runCli(['rdap', 'stripe.com', '--json'], { respond: () => Response.json({ domain: 'stripe.com' }) });
  assert.equal(r.code, 0);
  assert.equal(r.calls[0].headers['x-rapidapi-key'], 'test-key');
  assert.equal(r.calls[0].headers['x-rapidapi-host'], apis['rdap-whois'].host);
  assert.deepEqual(JSON.parse(r.out), { domain: 'stripe.com' });
});

test('batch commands POST a JSON body', async () => {
  const r = await runCli(['domain-batch', 'a.com', 'b.com'], { respond: () => Response.json({ count: 2, results: [] }) });
  assert.equal(r.calls[0].method, 'POST');
  assert.equal(r.calls[0].headers['content-type'], 'application/json');
  assert.deepEqual(JSON.parse(r.calls[0].body), { domains: ['a.com', 'b.com'] });
});

test('missing key stops before any request', async () => {
  for (const env of [{}, { RAPIDAPI_KEY: ' ' }]) {
    const r = await runCli(['rdap', 'stripe.com'], { env });
    assert.equal(r.code, 2);
    assert.match(r.err, /RAPIDAPI_KEY is not set/);
    assert.equal(r.calls.length, 0);
  }
});

test('the preview command never sends a key', async () => {
  for (const env of [{}, { RAPIDAPI_KEY: 'test-key' }]) {
    const r = await runCli(['form-d-sample'], { env, respond: () => Response.json({ filings: [] }) });
    assert.equal(r.code, 0);
    assert.equal(r.calls[0].headers['x-rapidapi-key'], undefined);
  }
});

test('explains API errors', async () => {
  const reply = (status, body, headers) => () => Response.json(body, { status, headers });
  const cases = [
    [reply(401, { message: 'Invalid API key' }), /HTTP 401: Invalid API key\n.*Check RAPIDAPI_KEY/],
    [reply(403, { message: 'You are not subscribed to this API.' }), /HTTP 403: You are not subscribed.*\n.*higher plan/],
    [reply(429, { message: 'Too many requests' }, { 'retry-after': '30' }), /HTTP 429.*\n.*Retry after: 30/],
    [reply(400, { error: { code: 'invalid_domain', message: 'Bad domain' } }), /HTTP 400: Bad domain/],
    [() => new Response('<html>', { status: 502 }), /HTTP 502$/],
    [() => new Response('<html>'), /not JSON/],
    [() => { throw new TypeError('fetch failed', { cause: { code: 'ENOTFOUND' } }); }, /Could not reach .*ENOTFOUND/],
    [() => { throw new DOMException('timed out', 'TimeoutError'); }, /No response .* after 60s/],
  ];
  for (const [respond, pattern] of cases) {
    const r = await runCli(['rdap', 'stripe.com'], { respond });
    assert.equal(r.code, 1);
    assert.match(r.err, pattern);
    assert.equal(r.out, '');
  }
});

test('--dry-run needs no key and does not print one', async () => {
  const r = await runCli(['rdap-batch', 'a.com', '--dry-run']);
  assert.equal(r.code, 0);
  assert.equal(r.calls.length, 0);
  assert.match(r.out, /^POST https:/);
  assert.match(r.out, /\{"domains":\["a.com"\]\}/);
  assert.doesNotMatch(r.out, /test-key/);
});

test('every command: help, example and summary fields line up with the response shape', () => {
  const get = (obj, path) => path.split('.').reduce((o, k) => o?.[k], obj);
  for (const [name, cmd] of Object.entries(commands)) {
    assert.match(helpText(name), new RegExp(`Usage: gc-api ${name}`));
    assert.ok(new URL(urlFor(...cmd.example.split(' '))));
    if (cmd.api === 'preview') continue;
    const data = fixtures[cmd.path];
    for (const [, path] of cmd.summary.fields) assert.notEqual(get(data, path), undefined, `${name}: ${path}`);
    for (const list of cmd.summary.lists) {
      for (const col of list.columns) assert.notEqual(get(data, `${list.path}.0.${col}`), undefined, `${name}: ${col}`);
    }
    const text = summarize(name, data);
    assert.ok(text.length > 0);
    assert.doesNotMatch(text, /undefined|\[object/, name);
  }
});

test('summary handles missing data and control characters', () => {
  assert.match(summarize('rdap', {}), /Nothing to summarize/);
  assert.equal(summarize('brand', { name: 'Evil\u001b[2J\nCo' }), 'Name  Evil [2J Co');
  assert.match(summarize('seo', { issues: Array(30).fill({ severity: 'low', message: 'x' }) }), /Issues \(30\)[\s\S]*5 more/);
});
