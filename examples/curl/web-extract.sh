#!/usr/bin/env bash
# Web Article, Markdown & Metadata Extractor
# https://rapidapi.com/NirPeled/api/web-article-markdown-metadata-extractor-api
# Usage: RAPIDAPI_KEY=YOUR_RAPIDAPI_KEY bash examples/curl/web-extract.sh
set -eu
: "${RAPIDAPI_KEY:?Set RAPIDAPI_KEY first}"
HOST="web-article-markdown-metadata-extractor-api.p.rapidapi.com"

# Main content as Markdown, plus author, date and word count.
curl -sS -G "https://$HOST/v1/extract/markdown" \
  -H "x-rapidapi-key: $RAPIDAPI_KEY" \
  -H "x-rapidapi-host: $HOST" \
  --data-urlencode "url=https://blog.cloudflare.com/"
echo

# Title, description, Open Graph, Twitter Card, JSON-LD and links.
curl -sS -G "https://$HOST/v1/extract/metadata" \
  -H "x-rapidapi-key: $RAPIDAPI_KEY" \
  -H "x-rapidapi-host: $HOST" \
  --data-urlencode "url=https://stripe.com"
echo
