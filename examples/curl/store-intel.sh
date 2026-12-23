#!/usr/bin/env bash
# Shopify & WooCommerce Store Intelligence
# https://rapidapi.com/NirPeled/api/shopify-woocommerce-store-intelligence
# Usage: RAPIDAPI_KEY=YOUR_RAPIDAPI_KEY bash examples/curl/store-intel.sh
set -eu
: "${RAPIDAPI_KEY:?Set RAPIDAPI_KEY first}"
HOST="shopify-woocommerce-store-intelligence.p.rapidapi.com"

# Full store profile. Add includeContacts=true for public business contacts (PRO and up).
curl -sS -G "https://$HOST/v1/store/profile" \
  -H "x-rapidapi-key: $RAPIDAPI_KEY" \
  -H "x-rapidapi-host: $HOST" \
  --data-urlencode "url=https://www.allbirds.com" \
  --data-urlencode "includeProducts=true"
echo

# Platform, apps and pixels only. PRO and up: the free plan gets a 403 here.
curl -sS -G "https://$HOST/v1/store/tech" \
  -H "x-rapidapi-key: $RAPIDAPI_KEY" \
  -H "x-rapidapi-host: $HOST" \
  --data-urlencode "url=https://colourpop.com"
echo
