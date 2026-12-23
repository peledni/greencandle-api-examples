# HTTP Redirect Chain & Header Tracer
# https://rapidapi.com/NirPeled/api/http-redirect-chain-header-tracer-api
# Usage: RAPIDAPI_KEY=YOUR_RAPIDAPI_KEY python examples/python/http_trace.py
import json
import os
import urllib.parse
import urllib.request

HOST = "http-redirect-chain-header-tracer-api.p.rapidapi.com"
KEY = os.environ["RAPIDAPI_KEY"]


def call(path, params=None):
    url = f"https://{HOST}{path}?{urllib.parse.urlencode(params or {})}"
    headers = {"x-rapidapi-key": KEY, "x-rapidapi-host": HOST, "user-agent": "greencandle-api-examples"}
    req = urllib.request.Request(url, headers=headers)
    # Raises urllib.error.HTTPError on 4xx/5xx; e.read() has the error body.
    with urllib.request.urlopen(req, timeout=60) as res:
        return json.load(res)


# Every redirect hop, up to 10. Use method=HEAD to skip response bodies.
trace = call("/v1/http/trace", {"url": "http://stripe.com", "method": "GET"})
for hop in trace["hops"]:
    print(hop["step"], hop["status"], f"{hop['latencyMs']}ms", hop["url"])
print("Stopped because:", trace["stopReason"])

# Response headers with a security header score, caching info and CDN detection.
result = call("/v1/http/headers", {"url": "https://stripe.com"})
print("Score:", result["securityHeaderScore"], "| CDN:", result["cdn"]["providers"])
for c in result["security"]["checks"]:
    if not c["ok"]:
        print(c["header"], "-", c["recommendation"])
