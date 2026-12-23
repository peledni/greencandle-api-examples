# SaaS Pricing & Tech Stack
# https://rapidapi.com/NirPeled/api/saas-pricing-tech-stack-api
# Usage: RAPIDAPI_KEY=YOUR_RAPIDAPI_KEY python examples/python/pricing_intel.py
import json
import os
import urllib.parse
import urllib.request

HOST = "saas-pricing-tech-stack-api.p.rapidapi.com"
KEY = os.environ["RAPIDAPI_KEY"]


def call(path, params=None):
    url = f"https://{HOST}{path}?{urllib.parse.urlencode(params or {})}"
    headers = {"x-rapidapi-key": KEY, "x-rapidapi-host": HOST, "user-agent": "greencandle-api-examples"}
    req = urllib.request.Request(url, headers=headers)
    # Raises urllib.error.HTTPError on 4xx/5xx; e.read() has the error body.
    with urllib.request.urlopen(req, timeout=60) as res:
        return json.load(res)


# Pricing tiers and tech stack. A bare domain works too, the pricing page is looked up for you.
pricing = call("/v1/pricing-intel/extract", {"url": "https://linear.app/pricing"})
site = pricing["site"]
print(site["domain"], site["status"], "confidence", site["extractionConfidence"])
for t in site["tiers"]:
    print(t["name"], "|", t["priceText"] or "no public price", "|", t["billingUnit"])

# Tech stack only.
tech = call("/v1/pricing-intel/stack", {"url": "https://linear.app"})
print(json.dumps(tech["stack"]["techStack"], indent=2))
