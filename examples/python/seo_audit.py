# SEO, Sitemap & Robots.txt Auditor
# https://rapidapi.com/NirPeled/api/seo-sitemap-robots-txt-auditor-api
# Usage: RAPIDAPI_KEY=YOUR_RAPIDAPI_KEY python examples/python/seo_audit.py
import json
import os
import urllib.parse
import urllib.request

HOST = "seo-sitemap-robots-txt-auditor-api.p.rapidapi.com"
KEY = os.environ["RAPIDAPI_KEY"]


def call(path, params=None):
    url = f"https://{HOST}{path}?{urllib.parse.urlencode(params or {})}"
    headers = {"x-rapidapi-key": KEY, "x-rapidapi-host": HOST, "user-agent": "greencandle-api-examples"}
    req = urllib.request.Request(url, headers=headers)
    # Raises urllib.error.HTTPError on 4xx/5xx; e.read() has the error body.
    with urllib.request.urlopen(req, timeout=60) as res:
        return json.load(res)


# On-page audit with a 0-100 score and an issue list.
audit = call("/v1/seo/audit", {"url": "https://stripe.com/pricing"})
print(audit["finalUrl"], audit["score"], audit["grade"])
for issue in audit["issues"]:
    print(f"[{issue['severity']}] {issue['message']}")

# robots.txt rules and sitemap stats. Note this one takes a domain, not a url.
report = call("/v1/seo/sitemap", {"domain": "stripe.com"})
sitemap = report.get("sitemap") or {}
print("robots.txt:", report["robots"]["found"], "| sitemap:", sitemap.get("url"), "| URLs:", sitemap.get("urlCount"))
