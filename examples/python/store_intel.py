# Shopify & WooCommerce Store Intelligence
# https://rapidapi.com/NirPeled/api/shopify-woocommerce-store-intelligence
# Usage: RAPIDAPI_KEY=YOUR_RAPIDAPI_KEY python examples/python/store_intel.py
import json
import os
import urllib.parse
import urllib.request

HOST = "shopify-woocommerce-store-intelligence.p.rapidapi.com"
KEY = os.environ["RAPIDAPI_KEY"]


def call(path, params=None):
    url = f"https://{HOST}{path}?{urllib.parse.urlencode(params or {})}"
    headers = {"x-rapidapi-key": KEY, "x-rapidapi-host": HOST, "user-agent": "greencandle-api-examples"}
    req = urllib.request.Request(url, headers=headers)
    # Raises urllib.error.HTTPError on 4xx/5xx; e.read() has the error body.
    with urllib.request.urlopen(req, timeout=60) as res:
        return json.load(res)


# Full store profile. Add includeContacts=true for public business contacts (PRO and up).
profile = call("/v1/store/profile", {"url": "https://www.allbirds.com", "includeProducts": True})
store = profile["store"]
print(store["storeName"], "|", store["platform"], "|", store["themeName"])
print(f"{store['catalogProductCount']} products, median price {store['priceMedian']} {store['currency']}")
print("Tech:", store["techStack"])

# Platform, apps and pixels only. PRO and up: the free plan gets a 403 here.
detected = call("/v1/store/tech", {"url": "https://colourpop.com"})
print(json.dumps(detected["tech"], indent=2))
