#!/usr/bin/env bash
# GET /health on all 10 APIs. Handy for seeing which ones your key is subscribed to.
# Each call goes through RapidAPI, so it can count against that API's quota.
# Usage: RAPIDAPI_KEY=YOUR_RAPIDAPI_KEY bash examples/curl/health.sh
set -eu
: "${RAPIDAPI_KEY:?Set RAPIDAPI_KEY first}"

for HOST in \
  ats-jobs-hiring-signals.p.rapidapi.com \
  shopify-woocommerce-store-intelligence.p.rapidapi.com \
  domain-dns-email-security-api.p.rapidapi.com \
  sec-edgar-filings-insider-trades-form-d-funding-api.p.rapidapi.com \
  saas-pricing-tech-stack-api.p.rapidapi.com \
  whois-rdap-domain-lifecycle-api.p.rapidapi.com \
  web-article-markdown-metadata-extractor-api.p.rapidapi.com \
  seo-sitemap-robots-txt-auditor-api.p.rapidapi.com \
  http-redirect-chain-header-tracer-api.p.rapidapi.com \
  company-brand-logo-social-links-extractor-api.p.rapidapi.com
do
  curl -sS -o /dev/null -w "%{http_code}  $HOST\n" "https://$HOST/health" \
    -H "x-rapidapi-key: $RAPIDAPI_KEY" \
    -H "x-rapidapi-host: $HOST"
done
