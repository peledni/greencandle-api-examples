# Domain, DNS & Email Security
# https://rapidapi.com/NirPeled/api/domain-dns-email-security-api
# Usage: RAPIDAPI_KEY=YOUR_RAPIDAPI_KEY python examples/python/domain_intel.py
import json
import os
import urllib.parse
import urllib.request

HOST = "domain-dns-email-security-api.p.rapidapi.com"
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


# DNS records, SPF/DKIM/DMARC and web posture for one domain.
result = call("/v1/domain-intel/analyze", {"domain": "stripe.com"})
profile = result["profile"]
print(profile["domain"], "email score", profile["emailSecurityScore"], profile["email"]["grade"])
print("DMARC policy:", profile["email"]["dmarc"]["policy"], "| mail:", profile["dns"]["mailProvider"])
for issue in profile["issues"]:
    print(f"[{issue['severity']}] {issue['message']}")

# Up to 20 domains per call. Unparseable input comes back in "invalid".
batch = call("/v1/domain-intel/batch", body={"domains": ["stripe.com", "github.com"]})
for item in batch["results"]:
    print(item["domain"], (item.get("profile") or {}).get("emailSecurityScore"))
print("Invalid:", batch.get("invalid"))
