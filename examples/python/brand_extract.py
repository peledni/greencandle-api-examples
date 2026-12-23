# Company Brand, Logo & Social Links Extractor
# https://rapidapi.com/NirPeled/api/company-brand-logo-social-links-extractor-api
# Usage: RAPIDAPI_KEY=YOUR_RAPIDAPI_KEY python examples/python/brand_extract.py
import json
import os
import urllib.parse
import urllib.request

HOST = "company-brand-logo-social-links-extractor-api.p.rapidapi.com"
KEY = os.environ["RAPIDAPI_KEY"]


def call(path, params=None):
    url = f"https://{HOST}{path}?{urllib.parse.urlencode(params or {})}"
    headers = {"x-rapidapi-key": KEY, "x-rapidapi-host": HOST, "user-agent": "greencandle-api-examples"}
    req = urllib.request.Request(url, headers=headers)
    # Raises urllib.error.HTTPError on 4xx/5xx; e.read() has the error body.
    with urllib.request.urlopen(req, timeout=60) as res:
        return json.load(res)


# Name, logo, colors, social profiles and key pages. Add refresh=true to bypass the cache.
brand = call("/v1/brand/extract", {"domain": "stripe.com"})
print(brand["name"], "|", (brand.get("logo") or {}).get("url"), "|", brand["colors"]["palette"])
for network, profiles in (brand.get("social") or {}).items():
    for p in profiles:
        print(network, p["url"])
print(brand["pages"])
