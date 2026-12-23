# WHOIS, RDAP & Domain Lifecycle
# https://rapidapi.com/NirPeled/api/whois-rdap-domain-lifecycle-api
# Usage: RAPIDAPI_KEY=YOUR_RAPIDAPI_KEY python examples/python/rdap_whois.py
import json
import os
import urllib.parse
import urllib.request

HOST = "whois-rdap-domain-lifecycle-api.p.rapidapi.com"
KEY = os.environ["RAPIDAPI_KEY"]


def call(path, params=None, body=None):
    url = f"https://{HOST}{path}?{urllib.parse.urlencode(params or {})}"
    headers = {"x-rapidapi-key": KEY, "x-rapidapi-host": HOST, "user-agent": "greencandle-api-examples"}
    data = None
    if body is not None:
        headers["content-type"] = "application/json"
        data = json.dumps(body).encode()
    req = urllib.request.Request(url, data=data, headers=headers)
    # Raises urllib.error.HTTPError on 4xx/5xx; e.read() has the error body.
    with urllib.request.urlopen(req, timeout=60) as res:
        return json.load(res)


# Registrar, dates, status codes, nameservers and DNSSEC for one domain.
reg = call("/v1/rdap/domain", {"domain": "stripe.com"})
print(reg["domain"], "|", reg["registrar"]["name"], "| created", reg["dates"]["created"])
print(f"expires {reg['dates']['expires']} ({reg['daysUntilExpiry']} days)")

# Up to 15 domains per call. A bad domain gets its own error, the rest still come back.
batch = call("/v1/rdap/batch", body={"domains": ["stripe.com", "github.com"]})
for r in batch["results"]:
    print(r["input"], f"{r['data']['daysUntilExpiry']} days left" if r["ok"] else r["error"]["message"])
