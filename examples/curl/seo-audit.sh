#!/usr/bin/env bash
# SEO, Sitemap & Robots.txt Auditor
# https://rapidapi.com/NirPeled/api/seo-sitemap-robots-txt-auditor-api
# Usage: RAPIDAPI_KEY=YOUR_RAPIDAPI_KEY bash examples/curl/seo-audit.sh
set -eu
: "${RAPIDAPI_KEY:?Set RAPIDAPI_KEY first}"
HOST="seo-sitemap-robots-txt-auditor-api.p.rapidapi.com"

# On-page audit with a 0-100 score and an issue list.
curl -sS -G "https://$HOST/v1/seo/audit" \
  -H "x-rapidapi-key: $RAPIDAPI_KEY" \
  -H "x-rapidapi-host: $HOST" \
  --data-urlencode "url=https://stripe.com/pricing"
echo

# robots.txt rules and sitemap stats. Note this one takes a domain, not a url.
curl -sS -G "https://$HOST/v1/seo/sitemap" \
  -H "x-rapidapi-key: $RAPIDAPI_KEY" \
  -H "x-rapidapi-host: $HOST" \
  --data-urlencode "domain=stripe.com"
echo
