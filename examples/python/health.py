# GET /health on all 10 APIs. Handy for seeing which ones your key is subscribed to.
# Each call goes through RapidAPI, so it can count against that API's quota.
# Usage: RAPIDAPI_KEY=YOUR_RAPIDAPI_KEY python examples/python/health.py
import os
import urllib.error
import urllib.request

KEY = os.environ["RAPIDAPI_KEY"]
HOSTS = [
    "ats-jobs-hiring-signals.p.rapidapi.com",
    "shopify-woocommerce-store-intelligence.p.rapidapi.com",
    "domain-dns-email-security-api.p.rapidapi.com",
    "sec-edgar-filings-insider-trades-form-d-funding-api.p.rapidapi.com",
    "saas-pricing-tech-stack-api.p.rapidapi.com",
    "whois-rdap-domain-lifecycle-api.p.rapidapi.com",
    "web-article-markdown-metadata-extractor-api.p.rapidapi.com",
    "seo-sitemap-robots-txt-auditor-api.p.rapidapi.com",
    "http-redirect-chain-header-tracer-api.p.rapidapi.com",
    "company-brand-logo-social-links-extractor-api.p.rapidapi.com",
]

for host in HOSTS:
    headers = {"x-rapidapi-key": KEY, "x-rapidapi-host": host, "user-agent": "greencandle-api-examples"}
    req = urllib.request.Request(f"https://{host}/health", headers=headers)
    try:
        with urllib.request.urlopen(req, timeout=60) as res:
            status = res.status
    except urllib.error.HTTPError as e:
        status = e.code
    print(status, host)
