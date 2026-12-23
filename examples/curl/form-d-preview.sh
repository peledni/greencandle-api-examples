#!/usr/bin/env bash
# Free Form D preview. No key, no RapidAPI account.
# Usage: bash examples/curl/form-d-preview.sh
set -eu
BASE="https://income-api.nir-greencandle.workers.dev/v1/feeds/form-d"

# Feed summary: date range, counts, top industries
curl -sS "$BASE/manifest"
echo

# Sample filings as JSON
curl -sS "$BASE/sample"
echo

# The same sample as CSV
curl -sS "$BASE/sample?format=csv"
