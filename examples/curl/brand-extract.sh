#!/usr/bin/env bash
# Company Brand, Logo & Social Links Extractor
# https://rapidapi.com/NirPeled/api/company-brand-logo-social-links-extractor-api
# Usage: RAPIDAPI_KEY=YOUR_RAPIDAPI_KEY bash examples/curl/brand-extract.sh
set -eu
: "${RAPIDAPI_KEY:?Set RAPIDAPI_KEY first}"
HOST="company-brand-logo-social-links-extractor-api.p.rapidapi.com"

# Name, logo, colors, social profiles and key pages. Add refresh=true to bypass the cache.
curl -sS -G "https://$HOST/v1/brand/extract" \
  -H "x-rapidapi-key: $RAPIDAPI_KEY" \
  -H "x-rapidapi-host: $HOST" \
  --data-urlencode "domain=stripe.com"
echo
