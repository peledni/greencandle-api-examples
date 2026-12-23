# SEC EDGAR Filings, Insider Trades & Form D Funding
# https://rapidapi.com/NirPeled/api/sec-edgar-filings-insider-trades-form-d-funding-api
# Usage: RAPIDAPI_KEY=YOUR_RAPIDAPI_KEY python examples/python/sec_edgar.py
import json
import os
import urllib.parse
import urllib.request

HOST = "sec-edgar-filings-insider-trades-form-d-funding-api.p.rapidapi.com"
KEY = os.environ["RAPIDAPI_KEY"]


def call(path, params=None):
    url = f"https://{HOST}{path}?{urllib.parse.urlencode(params or {})}"
    headers = {"x-rapidapi-key": KEY, "x-rapidapi-host": HOST, "user-agent": "greencandle-api-examples"}
    req = urllib.request.Request(url, headers=headers)
    # Raises urllib.error.HTTPError on 4xx/5xx; e.read() has the error body.
    with urllib.request.urlopen(req, timeout=60) as res:
        return json.load(res)


# Company profile plus latest filings. Look up by ticker, cik, or q (company name).
profile = call("/v1/sec/company", {"ticker": "AAPL", "limit": 5})
print(profile["company"]["name"], "| CIK", profile["company"]["cik"], "|", profile["company"]["sicDescription"])

# 8-Ks from the last 90 days, with item codes. from/to (YYYY-MM-DD) work instead of days.
eight_ks = call("/v1/sec/filings", {"ticker": "AAPL", "form": "8-K", "days": 90})
for f in eight_ks["filings"]:
    print(f["filingDate"], f["form"], f["itemDescriptions"], f["documentUrl"])

# Form 4 insider trades with parsed owners and transactions.
insider = call("/v1/sec/insider", {"ticker": "NVDA", "limit": 5})
for f in insider["filings"]:
    owners = f.get("reportingOwners") or [{}]
    for t in f.get("transactions") or []:
        print(t["transactionDate"], owners[0].get("name"), t["transactionDescription"], t["shares"], "@", t["pricePerShare"])

# Recent Form D raises matching "software", California and New York, without investment funds.
raises = call("/v1/sec/form-d", {
    "q": "software",
    "state": "CA,NY",
    "days": 30,
    "excludeFunds": True,
    "limit": 10,
})
for f in raises["filings"]:
    print(f["filingDate"], f["issuerName"], "|", f["industryGroup"], "| sold", f["totalAmountSold"], "of", f["totalOfferingAmount"])
