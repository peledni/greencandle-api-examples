#!/usr/bin/env bash
# SaaS Pricing & Tech Stack
# https://rapidapi.com/NirPeled/api/saas-pricing-tech-stack-api
# Usage: RAPIDAPI_KEY=YOUR_RAPIDAPI_KEY bash examples/curl/pricing-intel.sh
set -eu
: "${RAPIDAPI_KEY:?Set RAPIDAPI_KEY first}"
HOST="saas-pricing-tech-stack-api.p.rapidapi.com"

# Pricing tiers and tech stack. A bare domain works too, the pricing page is looked up for you.
curl -sS -G "https://$HOST/v1/pricing-intel/extract" \
  -H "x-rapidapi-key: $RAPIDAPI_KEY" \
  -H "x-rapidapi-host: $HOST" \
  --data-urlencode "url=https://linear.app/pricing"
echo

# Tech stack only.
curl -sS -G "https://$HOST/v1/pricing-intel/stack" \
  -H "x-rapidapi-key: $RAPIDAPI_KEY" \
  -H "x-rapidapi-host: $HOST" \
  --data-urlencode "url=https://linear.app"
echo
