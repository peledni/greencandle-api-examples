# Free Form D preview. No key, no RapidAPI account.
# Usage: python examples/python/form_d_preview.py
import csv
import io
import json
import urllib.request

BASE = "https://income-api.nir-greencandle.workers.dev/v1/feeds/form-d"


def get(path):
    # The default Python-urllib user agent gets a 403 here, so send our own.
    req = urllib.request.Request(BASE + path, headers={"user-agent": "greencandle-api-examples"})
    with urllib.request.urlopen(req, timeout=60) as res:
        return res.read().decode("utf-8")


manifest = json.loads(get("/manifest"))
print(f"{manifest['filingCount']} filings, {manifest['dateRange']['from']} to {manifest['dateRange']['to']}")

sample = json.loads(get("/sample"))
for f in sample["filings"]:
    print(f["filingDate"], f["issuerName"], "|", f["industryGroup"], "|", f["totalAmountSold"])

rows = list(csv.DictReader(io.StringIO(get("/sample?format=csv"))))
print(f"CSV: {len(rows)} rows, columns: {', '.join(rows[0])}")
