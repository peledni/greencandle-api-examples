# ATS Jobs & Hiring Signals
# https://rapidapi.com/NirPeled/api/ats-jobs-hiring-signals
# Usage: RAPIDAPI_KEY=YOUR_RAPIDAPI_KEY python examples/python/ats_jobs.py
import json
import os
import urllib.parse
import urllib.request

HOST = "ats-jobs-hiring-signals.p.rapidapi.com"
KEY = os.environ["RAPIDAPI_KEY"]


def call(path, params=None):
    url = f"https://{HOST}{path}?{urllib.parse.urlencode(params or {})}"
    headers = {"x-rapidapi-key": KEY, "x-rapidapi-host": HOST, "user-agent": "greencandle-api-examples"}
    req = urllib.request.Request(url, headers=headers)
    # Raises urllib.error.HTTPError on 4xx/5xx; e.read() has the error body.
    with urllib.request.urlopen(req, timeout=60) as res:
        return json.load(res)


# Open engineering jobs at one company. board takes a careers page URL or ats:slug
# (greenhouse, lever, ashby, smartrecruiters). For the next page, pass nextOffset as offset.
jobs = call("/v1/ats/jobs", {
    "board": "greenhouse:stripe",
    "keywords": "engineer",
    "workplaceType": "remote,hybrid",
    "limit": 10,
})
print(f"{jobs['totalMatching']} of {jobs['totalOpenRoles']} open roles match")
for job in jobs["jobs"]:
    print(job["title"], "|", job["location"], "|", job["jobUrl"])

# Hiring signals for the same board: role counts, velocity, department mix, new and closed roles.
# This one passes ats + slug, which is equivalent to board.
hiring = call("/v1/ats/signals", {"ats": "greenhouse", "slug": "stripe"})
print(json.dumps(hiring["signals"], indent=2))
