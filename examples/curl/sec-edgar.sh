#!/usr/bin/env bash
# SEC EDGAR Filings, Insider Trades & Form D Funding
# https://rapidapi.com/NirPeled/api/sec-edgar-filings-insider-trades-form-d-funding-api
# Usage: RAPIDAPI_KEY=YOUR_RAPIDAPI_KEY bash examples/curl/sec-edgar.sh
set -eu
: "${RAPIDAPI_KEY:?Set RAPIDAPI_KEY first}"
HOST="sec-edgar-filings-insider-trades-form-d-funding-api.p.rapidapi.com"

# Company profile plus latest filings. Look up by ticker, cik, or q (company name).
curl -sS -G "https://$HOST/v1/sec/company" \
  -H "x-rapidapi-key: $RAPIDAPI_KEY" \
  -H "x-rapidapi-host: $HOST" \
  --data-urlencode "ticker=AAPL" \
  --data-urlencode "limit=5"
echo

# 8-Ks from the last 90 days, with item codes. from/to (YYYY-MM-DD) work instead of days.
curl -sS -G "https://$HOST/v1/sec/filings" \
  -H "x-rapidapi-key: $RAPIDAPI_KEY" \
  -H "x-rapidapi-host: $HOST" \
  --data-urlencode "ticker=AAPL" \
  --data-urlencode "form=8-K" \
  --data-urlencode "days=90"
echo

# Form 4 insider trades with parsed owners and transactions.
curl -sS -G "https://$HOST/v1/sec/insider" \
  -H "x-rapidapi-key: $RAPIDAPI_KEY" \
  -H "x-rapidapi-host: $HOST" \
  --data-urlencode "ticker=NVDA" \
  --data-urlencode "limit=5"
echo

# Recent Form D raises matching "software", California and New York, without investment funds.
curl -sS -G "https://$HOST/v1/sec/form-d" \
  -H "x-rapidapi-key: $RAPIDAPI_KEY" \
  -H "x-rapidapi-host: $HOST" \
  --data-urlencode "q=software" \
  --data-urlencode "state=CA,NY" \
  --data-urlencode "days=30" \
  --data-urlencode "excludeFunds=true" \
  --data-urlencode "limit=10"
echo
