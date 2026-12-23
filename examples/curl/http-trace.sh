#!/usr/bin/env bash
# HTTP Redirect Chain & Header Tracer
# https://rapidapi.com/NirPeled/api/http-redirect-chain-header-tracer-api
# Usage: RAPIDAPI_KEY=YOUR_RAPIDAPI_KEY bash examples/curl/http-trace.sh
set -eu
: "${RAPIDAPI_KEY:?Set RAPIDAPI_KEY first}"
HOST="http-redirect-chain-header-tracer-api.p.rapidapi.com"

# Every redirect hop, up to 10. Use method=HEAD to skip response bodies.
curl -sS -G "https://$HOST/v1/http/trace" \
  -H "x-rapidapi-key: $RAPIDAPI_KEY" \
  -H "x-rapidapi-host: $HOST" \
  --data-urlencode "url=http://stripe.com" \
  --data-urlencode "method=GET"
echo

# Response headers with a security header score, caching info and CDN detection.
curl -sS -G "https://$HOST/v1/http/headers" \
  -H "x-rapidapi-key: $RAPIDAPI_KEY" \
  -H "x-rapidapi-host: $HOST" \
  --data-urlencode "url=https://stripe.com"
echo
