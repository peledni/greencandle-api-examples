import contextlib
import email.message
import io
import json
import os
import re
import runpy
import sys
import unittest
import urllib.error
import urllib.parse
from pathlib import Path
from unittest import mock

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "cli"))
import gc_api  # noqa: E402

FIXTURES = json.loads((ROOT / "test" / "fixtures.json").read_text(encoding="utf-8"))


class FakeResponse(io.BytesIO):
    status = 200


def run_cli(*argv, respond=None, key="test-key"):
    """Returns (exit code, stdout, stderr, requests sent)."""
    requests = []

    def urlopen(req, timeout=None):
        requests.append(req)
        result = respond(req) if callable(respond) else respond
        if isinstance(result, Exception):
            raise result
        return FakeResponse(result if isinstance(result, bytes) else json.dumps(result).encode())

    out, err = io.StringIO(), io.StringIO()
    with mock.patch("urllib.request.urlopen", urlopen), mock.patch.dict(os.environ, {"RAPIDAPI_KEY": key}):
        with contextlib.redirect_stdout(out), contextlib.redirect_stderr(err):
            try:
                code = gc_api.main(list(argv))
            except SystemExit as e:
                code = e.code
    return code, out.getvalue(), err.getvalue(), requests


def http_error(status, body, headers=()):
    message = email.message.Message()
    for name, value in headers:
        message[name] = value
    return urllib.error.HTTPError("https://x", status, "", message, io.BytesIO(json.dumps(body).encode()))


class CliTest(unittest.TestCase):
    def url(self, *argv):
        code, out, err, _ = run_cli(*argv, "--dry-run")
        self.assertEqual(code, 0, err)
        return out.splitlines()[0].split(" ", 1)[1]

    def test_urls(self):
        self.assertEqual(
            self.url("rdap", "stripe.com"),
            "https://whois-rdap-domain-lifecycle-api.p.rapidapi.com/v1/rdap/domain?domain=stripe.com",
        )
        self.assertTrue(self.url("sec", "320193").endswith("?cik=320193"))
        self.assertTrue(self.url("sec", "BRK.B").endswith("?ticker=BRK.B"))
        self.assertTrue(self.url("jobs", "--ats", "lever", "--slug", "acme").endswith("?ats=lever&slug=acme"))
        self.assertTrue(self.url("form-d", "--no-details", "--exclude-funds").endswith("?excludeFunds=true&details=false"))

    def test_bad_input(self):
        for argv in (
            ["nope"],
            ["rdap"],
            ["jobs", "--ats", "lever"],
            ["form-d", "--limit", "51"],
            ["trace", "x.com", "--method", "POST"],
            ["rdap-batch"] + ["a.com"] * 16,
        ):
            with self.subTest(argv=argv):
                code, _, err, requests = run_cli(*argv)
                self.assertEqual((code, requests), (2, []))
                self.assertTrue(err)

    def test_headers_and_body(self):
        code, _, _, (req,) = run_cli("rdap-batch", "a.com", "b.com", respond={"results": []})
        self.assertEqual(code, 0)
        self.assertEqual(req.get_method(), "POST")
        self.assertEqual(req.get_header("X-rapidapi-key"), "test-key")
        self.assertEqual(req.get_header("X-rapidapi-host"), req.host)
        self.assertEqual(json.loads(req.data), {"domains": ["a.com", "b.com"]})

    def test_missing_key(self):
        code, _, err, requests = run_cli("rdap", "stripe.com", key="")
        self.assertEqual((code, requests), (2, []))
        self.assertIn("RAPIDAPI_KEY is not set", err)

    def test_preview_never_sends_a_key(self):
        code, _, _, (req,) = run_cli("form-d-sample", respond={"filings": []})
        self.assertEqual(code, 0)
        self.assertFalse(req.has_header("X-rapidapi-key"))

    def test_errors(self):
        cases = [
            (http_error(401, {"message": "Invalid API key"}), "Check RAPIDAPI_KEY"),
            (http_error(403, {"message": "Not subscribed"}), "higher plan"),
            (http_error(429, {"message": "Too many"}, [("retry-after", "30")]), "Retry after: 30."),
            (http_error(400, {"error": {"code": "invalid_domain", "message": "Bad domain"}}), "HTTP 400: Bad domain"),
            (urllib.error.URLError("no route"), "Could not reach"),
            (TimeoutError(), "No response"),
            (b"<html>", "not JSON"),
        ]
        for respond, expected in cases:
            with self.subTest(expected=expected):
                code, out, err, _ = run_cli("rdap", "stripe.com", respond=respond)
                self.assertEqual((code, out), (1, ""))
                self.assertIn(expected, err)

    def test_every_command_summarizes(self):
        for name, cmd in gc_api.COMMANDS.items():
            if cmd["api"] == "preview":
                continue
            with self.subTest(command=name):
                code, out, err, _ = run_cli(*cmd["example"].split(), respond=FIXTURES[cmd["path"]])
                self.assertEqual(code, 0, err)
                self.assertNotIn("Nothing to summarize", out)


class ExamplesTest(unittest.TestCase):
    def test_examples(self):
        hosts = {api["host"] for api in gc_api.APIS.values()}
        by_path = {cmd["path"]: cmd for cmd in gc_api.COMMANDS.values()}
        for script in sorted((ROOT / "examples" / "python").glob("*.py")):
            if script.name == "form_d_preview.py":  # needs the network
                continue
            called = []

            def urlopen(req, timeout=None):
                url = urllib.parse.urlsplit(req.full_url)
                self.assertEqual(req.get_header("X-rapidapi-key"), "test-key")
                self.assertEqual(req.get_header("X-rapidapi-host"), url.netloc)
                self.assertIn(url.netloc, hosts)
                if url.path == "/health":
                    return FakeResponse(b"{}")
                cmd = by_path[url.path]
                self.assertEqual(gc_api.APIS[cmd["api"]]["host"], url.netloc)
                self.assertEqual(req.get_method(), cmd["method"])
                allowed = {*cmd["params"], cmd["arg"]["param"], cmd["arg"].get("digitsParam")}
                self.assertLessEqual({k for k, _ in urllib.parse.parse_qsl(url.query)}, allowed)
                called.append(url.path)
                return FakeResponse(json.dumps(FIXTURES[url.path]).encode())

            with self.subTest(script=script.name):
                with mock.patch("urllib.request.urlopen", urlopen), mock.patch.dict(os.environ, {"RAPIDAPI_KEY": "test-key"}):
                    with contextlib.redirect_stdout(io.StringIO()):
                        runpy.run_path(str(script))
                host = re.search(r'^HOST = "(.+)"', script.read_text(encoding="utf-8"), re.M)
                if host:
                    expected = {p for p, c in by_path.items() if gc_api.APIS[c["api"]]["host"] == host.group(1)}
                    self.assertEqual(set(called), expected)


if __name__ == "__main__":
    unittest.main()
