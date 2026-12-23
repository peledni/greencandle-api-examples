#!/usr/bin/env bash
# WHOIS, RDAP & Domain Lifecycle
# https://rapidapi.com/NirPeled/api/whois-rdap-domain-lifecycle-api
# Usage: RAPIDAPI_KEY=YOUR_RAPIDAPI_KEY bash examples/curl/rdap-whois.sh
set -eu
: "${RAPIDAPI_KEY:?Set RAPIDAPI_KEY first}"
HOST="whois-rdap-domain-lifecycle-api.p.rapidapi.com"

# Registrar, dates, status codes, nameservers and DNSSEC for one domain.
curl -sS -G "https://$HOST/v1/rdap/domain" \
  -H "x-rapidapi-key: $RAPIDAPI_KEY" \
  -H "x-rapidapi-host: $HOST" \
  --data-urlencode "domain=stripe.com"
echo

# Up to 15 domains per call. A bad domain gets its own error, the rest still come back.
curl -sS -X POST "https://$HOST/v1/rdap/batch" \
  -H "x-rapidapi-key: $RAPIDAPI_KEY" \
  -H "x-rapidapi-host: $HOST" \
  -H "content-type: application/json" \
  -d '{"domains": ["stripe.com", "github.com"]}'
echo
