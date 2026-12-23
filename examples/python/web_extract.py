# Web Article, Markdown & Metadata Extractor
# https://rapidapi.com/NirPeled/api/web-article-markdown-metadata-extractor-api
# Usage: RAPIDAPI_KEY=YOUR_RAPIDAPI_KEY python examples/python/web_extract.py
import json
import os
import urllib.parse
import urllib.request

HOST = "web-article-markdown-metadata-extractor-api.p.rapidapi.com"
KEY = os.environ["RAPIDAPI_KEY"]


def call(path, params=None):
    url = f"https://{HOST}{path}?{urllib.parse.urlencode(params or {})}"
    headers = {"x-rapidapi-key": KEY, "x-rapidapi-host": HOST, "user-agent": "greencandle-api-examples"}
    req = urllib.request.Request(url, headers=headers)
    # Raises urllib.error.HTTPError on 4xx/5xx; e.read() has the error body.
    with urllib.request.urlopen(req, timeout=60) as res:
        return json.load(res)


# Main content as Markdown, plus author, date and word count.
article = call("/v1/extract/markdown", {"url": "https://blog.cloudflare.com/"})
print(article["title"], f"({article['wordCount']} words)")
print(article["markdown"][:500])

# Title, description, Open Graph, Twitter Card, JSON-LD and links.
meta = call("/v1/extract/metadata", {"url": "https://stripe.com"})
print(meta["title"], "|", meta["description"])
print(meta["openGraph"], meta["jsonLdTypes"])
