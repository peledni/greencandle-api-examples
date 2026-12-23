# greencandle-api-examples

Request examples and a small CLI for 10 APIs on RapidAPI. They cover hiring data, ecommerce stores, DNS and email security, SEC filings, SaaS pricing, domain registration, page extraction, SEO checks, redirects and brand data.

Every endpoint has a curl, JavaScript and Python version. JavaScript needs Node 18.19+ and uses the built-in `fetch`. Python needs 3.9+ and uses only the standard library. There is nothing to install.

## Get a key

1. Create an account at [rapidapi.com](https://rapidapi.com).
2. Open an API from the table below and subscribe to a plan. Each API has its own subscription, so do this for every API you want to call.
3. Copy the `X-RapidAPI-Key` value from the API's Endpoints > Code Snippets panel. The same key works for all the APIs you subscribe to.

Then put it in your environment:

```bash
export RAPIDAPI_KEY=YOUR_RAPIDAPI_KEY
```

```powershell
$env:RAPIDAPI_KEY = "YOUR_RAPIDAPI_KEY"
```

## The APIs

| API | Endpoints | Examples |
| --- | --- | --- |
| [ATS Jobs & Hiring Signals](https://rapidapi.com/NirPeled/api/ats-jobs-hiring-signals) | `GET /v1/ats/jobs`<br>`GET /v1/ats/signals` | [curl](examples/curl/ats-jobs.sh) · [js](examples/javascript/ats-jobs.mjs) · [python](examples/python/ats_jobs.py) |
| [Shopify & WooCommerce Store Intelligence](https://rapidapi.com/NirPeled/api/shopify-woocommerce-store-intelligence) | `GET /v1/store/profile`<br>`GET /v1/store/tech` | [curl](examples/curl/store-intel.sh) · [js](examples/javascript/store-intel.mjs) · [python](examples/python/store_intel.py) |
| [Domain, DNS & Email Security](https://rapidapi.com/NirPeled/api/domain-dns-email-security-api) | `GET /v1/domain-intel/analyze`<br>`POST /v1/domain-intel/batch` | [curl](examples/curl/domain-intel.sh) · [js](examples/javascript/domain-intel.mjs) · [python](examples/python/domain_intel.py) |
| [SEC EDGAR Filings, Insider Trades & Form D Funding](https://rapidapi.com/NirPeled/api/sec-edgar-filings-insider-trades-form-d-funding-api) | `GET /v1/sec/company`<br>`GET /v1/sec/filings`<br>`GET /v1/sec/insider`<br>`GET /v1/sec/form-d` | [curl](examples/curl/sec-edgar.sh) · [js](examples/javascript/sec-edgar.mjs) · [python](examples/python/sec_edgar.py) |
| [SaaS Pricing & Tech Stack](https://rapidapi.com/NirPeled/api/saas-pricing-tech-stack-api) | `GET /v1/pricing-intel/extract`<br>`GET /v1/pricing-intel/stack` | [curl](examples/curl/pricing-intel.sh) · [js](examples/javascript/pricing-intel.mjs) · [python](examples/python/pricing_intel.py) |
| [WHOIS, RDAP & Domain Lifecycle](https://rapidapi.com/NirPeled/api/whois-rdap-domain-lifecycle-api) | `GET /v1/rdap/domain`<br>`POST /v1/rdap/batch` | [curl](examples/curl/rdap-whois.sh) · [js](examples/javascript/rdap-whois.mjs) · [python](examples/python/rdap_whois.py) |
| [Web Article, Markdown & Metadata Extractor](https://rapidapi.com/NirPeled/api/web-article-markdown-metadata-extractor-api) | `GET /v1/extract/markdown`<br>`GET /v1/extract/metadata` | [curl](examples/curl/web-extract.sh) · [js](examples/javascript/web-extract.mjs) · [python](examples/python/web_extract.py) |
| [SEO, Sitemap & Robots.txt Auditor](https://rapidapi.com/NirPeled/api/seo-sitemap-robots-txt-auditor-api) | `GET /v1/seo/audit`<br>`GET /v1/seo/sitemap` | [curl](examples/curl/seo-audit.sh) · [js](examples/javascript/seo-audit.mjs) · [python](examples/python/seo_audit.py) |
| [HTTP Redirect Chain & Header Tracer](https://rapidapi.com/NirPeled/api/http-redirect-chain-header-tracer-api) | `GET /v1/http/trace`<br>`GET /v1/http/headers` | [curl](examples/curl/http-trace.sh) · [js](examples/javascript/http-trace.mjs) · [python](examples/python/http_trace.py) |
| [Company Brand, Logo & Social Links Extractor](https://rapidapi.com/NirPeled/api/company-brand-logo-social-links-extractor-api) | `GET /v1/brand/extract` | [curl](examples/curl/brand-extract.sh) · [js](examples/javascript/brand-extract.mjs) · [python](examples/python/brand_extract.py) |

Each API also has `GET /health`. The `health` example in each language folder calls it on all 10, which is a quick way to see which ones your key is subscribed to.

Each file in `examples/` runs on its own, so you can copy one out of the repo. Running a file calls every endpoint in it once, and those calls count against your quota.

```bash
bash examples/curl/rdap-whois.sh
node examples/javascript/rdap-whois.mjs
python examples/python/rdap_whois.py
```

### Calling an endpoint directly

Requests go to the API's own gateway host and need two headers:

```bash
curl -G "https://whois-rdap-domain-lifecycle-api.p.rapidapi.com/v1/rdap/domain" \
  -H "x-rapidapi-key: $RAPIDAPI_KEY" \
  -H "x-rapidapi-host: whois-rdap-domain-lifecycle-api.p.rapidapi.com" \
  --data-urlencode "domain=stripe.com"
```

All the hosts are in [cli/endpoints.json](cli/endpoints.json). If one ever stops working, the current host is on the API's RapidAPI page under Endpoints > Code Snippets.

The two batch endpoints take a JSON body. The limit is 20 domains for `/v1/domain-intel/batch` and 15 for `/v1/rdap/batch`:

```json
{ "domains": ["stripe.com", "github.com"] }
```

## CLI

```bash
node cli/gc-api.js rdap stripe.com
node cli/gc-api.js seo https://example.com
node cli/gc-api.js store https://some-store.com
node cli/gc-api.js jobs greenhouse:stripe --keywords engineer --limit 10
node cli/gc-api.js form-d software --state CA,NY --exclude-funds
node cli/gc-api.js domain-batch stripe.com github.com --json
```

You get a short summary by default and the full response with `--json`. `--dry-run` prints the request without sending it, and doesn't need a key.

| Command | Endpoint |
| --- | --- |
| `jobs`, `signals` | `/v1/ats/jobs`, `/v1/ats/signals` |
| `store`, `store-tech` | `/v1/store/profile`, `/v1/store/tech` |
| `domain`, `domain-batch` | `/v1/domain-intel/analyze`, `/v1/domain-intel/batch` |
| `sec`, `sec-filings`, `sec-insider`, `form-d` | `/v1/sec/company`, `/v1/sec/filings`, `/v1/sec/insider`, `/v1/sec/form-d` |
| `pricing`, `stack` | `/v1/pricing-intel/extract`, `/v1/pricing-intel/stack` |
| `rdap`, `rdap-batch` | `/v1/rdap/domain`, `/v1/rdap/batch` |
| `markdown`, `metadata` | `/v1/extract/markdown`, `/v1/extract/metadata` |
| `seo`, `sitemap` | `/v1/seo/audit`, `/v1/seo/sitemap` |
| `trace`, `headers` | `/v1/http/trace`, `/v1/http/headers` |
| `brand` | `/v1/brand/extract` |
| `form-d-sample` | Free Form D preview, no key needed |

`node cli/gc-api.js <command> --help` lists the options for a command. To get `gc-api` on your PATH, run `npm link` in the repo.

There is also a Python version with the same commands: `python cli/gc_api.py rdap stripe.com`.

Exit codes are 0 for success, 1 when a request fails and 2 for bad arguments or a missing key.

### Common errors

| Status | Usual cause |
| --- | --- |
| 401 | The key is wrong or missing. |
| 403 | You aren't subscribed to that API, or the endpoint or option needs a higher plan. `/v1/store/tech`, `includeContacts` and `includeDescription` need PRO or up. |
| 429 | You hit the rate limit or the monthly quota. |

## Try something without a key

Two Form D preview endpoints are open:

```bash
curl "https://income-api.nir-greencandle.workers.dev/v1/feeds/form-d/sample"
curl "https://income-api.nir-greencandle.workers.dev/v1/feeds/form-d/sample?format=csv"
curl "https://income-api.nir-greencandle.workers.dev/v1/feeds/form-d/manifest"
```

Or run `node cli/gc-api.js form-d-sample`. If you call these from Python, set your own `User-Agent`, because the `urllib` default gets a 403.

## Related tools

**Chrome extension.** [Storefront Inspector](https://chromewebstore.google.com/detail/storefront-inspector-shop/focoabnhcpffmcnkmjjbibfkfjkhiibj) detects the apps on Shopify and WooCommerce stores. Free.

**Apify Actors**, if you'd rather run jobs on Apify than call an API:

- [ATS Jobs Signals](https://apify.com/peledini/ats-jobs-signals)
- [Shopify Store Intel](https://apify.com/peledini/shopify-store-intel)
- [Domain, DNS & Email Intel](https://apify.com/peledini/domain-dns-email-intel)
- [SEC EDGAR Filings & Funding](https://apify.com/peledini/sec-edgar-filings-funding)
- [SaaS Pricing & Stack Extractor](https://apify.com/peledini/saas-pricing-stack-extractor)

**Data feeds on Gumroad**, if you want files instead of requests:

- [Hiring Signals Feed](https://candlelight325.gumroad.com/l/bqevi)
- [Store Intel Feed (Shopify & WooCommerce stores)](https://candlelight325.gumroad.com/l/erzwud)
- [Weekly SEC Form D Newly Funded Startups](https://candlelight325.gumroad.com/l/tiosta)

## Tests

```bash
npm test
npm run test:py
```

Both run offline against mocked responses. `test/fixtures.json` holds placeholder values in the shape of the real responses, not real data.

## License

[MIT](LICENSE)
