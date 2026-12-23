#!/usr/bin/env bash
# ATS Jobs & Hiring Signals
# https://rapidapi.com/NirPeled/api/ats-jobs-hiring-signals
# Usage: RAPIDAPI_KEY=YOUR_RAPIDAPI_KEY bash examples/curl/ats-jobs.sh
set -eu
: "${RAPIDAPI_KEY:?Set RAPIDAPI_KEY first}"
HOST="ats-jobs-hiring-signals.p.rapidapi.com"

# Open engineering jobs at one company. board takes a careers page URL or ats:slug
# (greenhouse, lever, ashby, smartrecruiters). For the next page, pass nextOffset as offset.
curl -sS -G "https://$HOST/v1/ats/jobs" \
  -H "x-rapidapi-key: $RAPIDAPI_KEY" \
  -H "x-rapidapi-host: $HOST" \
  --data-urlencode "board=greenhouse:stripe" \
  --data-urlencode "keywords=engineer" \
  --data-urlencode "workplaceType=remote,hybrid" \
  --data-urlencode "limit=10"
echo

# Hiring signals for the same board: role counts, velocity, department mix, new and closed roles.
# This one passes ats + slug, which is equivalent to board.
curl -sS -G "https://$HOST/v1/ats/signals" \
  -H "x-rapidapi-key: $RAPIDAPI_KEY" \
  -H "x-rapidapi-host: $HOST" \
  --data-urlencode "ats=greenhouse" \
  --data-urlencode "slug=stripe"
echo
