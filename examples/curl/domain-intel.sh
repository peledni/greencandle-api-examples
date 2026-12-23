#!/usr/bin/env bash
# Domain, DNS & Email Security
# https://rapidapi.com/NirPeled/api/domain-dns-email-security-api
# Usage: RAPIDAPI_KEY=YOUR_RAPIDAPI_KEY bash examples/curl/domain-intel.sh
set -eu
: "${RAPIDAPI_KEY:?Set RAPIDAPI_KEY first}"
HOST="domain-dns-email-security-api.p.rapidapi.com"

# DNS records, SPF/DKIM/DMARC and web posture for one domain.
curl -sS -G "https://$HOST/v1/domain-intel/analyze" \
  -H "x-rapidapi-key: $RAPIDAPI_KEY" \
  -H "x-rapidapi-host: $HOST" \
  --data-urlencode "domain=stripe.com"
echo

# Up to 20 domains per call. Unparseable input comes back in "invalid".
curl -sS -X POST "https://$HOST/v1/domain-intel/batch" \
  -H "x-rapidapi-key: $RAPIDAPI_KEY" \
  -H "x-rapidapi-host: $HOST" \
  -H "content-type: application/json" \
  -d '{"domains": ["stripe.com", "github.com"]}'
echo
