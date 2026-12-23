#!/usr/bin/env python3
"""Same commands as gc-api.js, standard library only. Python 3.9+."""
import argparse
import json
import os
import re
import sys
import urllib.error
import urllib.parse
import urllib.request

# Shared with the Node CLI: hosts, paths, flags and summary layouts.
with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "endpoints.json"), encoding="utf-8") as f:
    REGISTRY = json.load(f)
APIS, COMMANDS = REGISTRY["apis"], REGISTRY["commands"]
MAX_ROWS = 25


class UsageError(Exception):
    pass


class ApiError(Exception):
    pass


def to_flag(param):
    return "--" + re.sub(r"[A-Z]", lambda m: "-" + m.group().lower(), param)


def bounded_int(low, high):
    def parse(value):
        n = int(value)
        if (low is not None and n < low) or (high is not None and n > high):
            limits = f"{low} or more" if high is None else f"between {low} and {high}"
            raise argparse.ArgumentTypeError(f"must be {limits}")
        return n

    parse.__name__ = "whole number"
    return parse


def build_parser():
    common = argparse.ArgumentParser(add_help=False, allow_abbrev=False)
    common.add_argument("--json", action="store_true", dest="as_json", help="print the raw JSON response")
    common.add_argument("--dry-run", action="store_true", help="print the request without sending it")
    common.add_argument("--timeout", type=bounded_int(1, 600), default=60, metavar="S", help="seconds to wait (default 60)")

    parser = argparse.ArgumentParser(
        prog="gc_api.py", allow_abbrev=False, epilog="Set RAPIDAPI_KEY to your RapidAPI key before running."
    )
    subs = parser.add_subparsers(dest="command", required=True, metavar="command")
    for name, cmd in COMMANDS.items():
        sub = subs.add_parser(
            name,
            parents=[common],
            allow_abbrev=False,
            help=cmd["description"],
            description=f"{cmd['description']}. Calls {cmd['method']} {cmd['path']}",
            epilog=f"Example: gc_api.py {cmd['example']}",
        )
        arg = cmd["arg"]
        if arg:
            nargs = "+" if arg.get("variadic") else None if arg.get("required") else "?"
            sub.add_argument("arg", nargs=nargs, metavar=arg["name"])
        for param, spec in cmd["params"].items():
            options = {"dest": "param_" + param, "default": None, "help": spec["description"]}
            if spec["type"] == "boolean":
                options["action"] = argparse.BooleanOptionalAction
            elif spec["type"] == "integer":
                options.update(type=bounded_int(spec.get("min"), spec.get("max")), metavar="N")
            elif "enum" in spec:
                options["choices"] = spec["enum"]
            else:
                options["metavar"] = "VALUE"
            sub.add_argument(to_flag(param), **options)
    return parser


def build_request(opts):
    cmd = COMMANDS[opts.command]
    api, arg = APIS[cmd["api"]], cmd["arg"]
    params = {p: getattr(opts, "param_" + p) for p in cmd["params"]}
    params = {k: v for k, v in params.items() if v is not None}
    value = getattr(opts, "arg", None)
    query, body = {}, None

    if arg and arg.get("variadic"):
        if len(value) > arg["max"]:
            raise UsageError(f'"{opts.command}" takes at most {arg["max"]} domains, got {len(value)}.')
        body = {arg["param"]: value}
    elif value is not None:
        digits = "digitsParam" in arg and re.fullmatch(r"[0-9]+", value)
        query[arg["digitsParam"] if digits else arg["param"]] = value
    elif arg and "orFlags" in arg and not all(f in params for f in arg["orFlags"]):
        alternative = " and ".join(to_flag(f) for f in arg["orFlags"])
        raise UsageError(f'"{opts.command}" needs a {arg["name"]}, or {alternative}. Example: gc_api.py {cmd["example"]}')

    query.update({k: str(v).lower() if isinstance(v, bool) else v for k, v in params.items()})
    url = f"https://{api['host']}{cmd['path']}"
    if query:
        url += "?" + urllib.parse.urlencode(query)
    return {
        "method": cmd["method"],
        "url": url,
        "host": api["host"],
        "api_name": api["name"],
        "keyless": api.get("keyless", False),
        "body": body,
    }


def explain_error(status, data, request, retry_after=None):
    # The gateway sends {"message": "..."}, the APIs send {"error": {"code", "message"}}.
    detail = None
    if isinstance(data, dict):
        error = data.get("error")
        detail = (error.get("message") if isinstance(error, dict) else None) or data.get("message")
    wait = f"Retry after: {retry_after}." if retry_after else "Wait, or check your usage on RapidAPI."
    hints = {
        401: "RapidAPI rejected the key. Check RAPIDAPI_KEY.",
        403: f'Either your RapidAPI account is not subscribed to "{request["api_name"]}", '
        "or this endpoint or option needs a higher plan.",
        429: f"Rate limit or monthly quota reached. {wait}",
    }
    first = f"HTTP {status}: {detail}" if detail else f"HTTP {status}"
    return "\n".join(filter(None, [first, hints.get(status)]))


def parse_json(raw):
    try:
        return json.loads(raw)
    except ValueError:
        return None


def send(request, key, timeout=60):
    headers = {"accept": "application/json", "user-agent": "gc-api"}
    if not request["keyless"]:
        headers.update({"x-rapidapi-key": key, "x-rapidapi-host": request["host"]})
    payload = None
    if request["body"]:
        headers["content-type"] = "application/json"
        payload = json.dumps(request["body"]).encode()
    req = urllib.request.Request(request["url"], data=payload, headers=headers, method=request["method"])
    try:
        with urllib.request.urlopen(req, timeout=timeout) as res:
            status, raw = res.status, res.read()
    except urllib.error.HTTPError as e:
        raise ApiError(explain_error(e.code, parse_json(e.read()), request, e.headers.get("retry-after"))) from None
    except TimeoutError:
        raise ApiError(f"No response from {request['host']} after {timeout}s.") from None
    except OSError as e:
        raise ApiError(f"Could not reach {request['host']}: {getattr(e, 'reason', e)}") from None
    data = parse_json(raw)
    if data is None:
        raise ApiError(f"{request['host']} answered {status} but the body was not JSON.")
    return data


def get(obj, path):
    for part in path.split("."):
        if isinstance(obj, dict):
            obj = obj.get(part)
        elif isinstance(obj, list) and part.isdigit() and int(part) < len(obj):
            obj = obj[int(part)]
        else:
            return None
    return obj


def is_empty(value):
    return value is None or value == "" or (isinstance(value, (list, dict)) and not value)


def inline(value):
    if isinstance(value, bool):
        return "yes" if value else "no"
    if isinstance(value, list):
        return ", ".join(inline(v) for v in value)
    if isinstance(value, dict):
        return ", ".join(f"{k}={inline(v)}" for k, v in value.items() if not is_empty(v))
    # API data comes from third-party pages, so drop control characters before printing it.
    return re.sub(r"[\x00-\x1f\x7f-\x9f]+", " ", "" if value is None else str(value)).strip()


def row(item, columns):
    return "  |  ".join(inline(v) for v in (get(item, c) for c in columns) if not is_empty(v))


def summarize(command, data):
    summary = COMMANDS[command]["summary"]
    lines = []
    shown = [(label, get(data, path)) for label, path in summary["fields"]]
    shown = [(label, value) for label, value in shown if not is_empty(value)]
    width = max((len(label) for label, _ in shown), default=0)
    for label, value in shown:
        if isinstance(value, dict):
            lines.append(f"{label}:")
            lines += [f"  {inline(k)}: {inline(v)}" for k, v in value.items() if not is_empty(v)]
        else:
            lines.append(f"{label:<{width}}  {inline(value)}")
    for block in summary["lists"]:
        items = get(data, block["path"]) or []
        lines += ["", f"{block['title']} ({len(items)})"]
        for item in items[:MAX_ROWS]:
            lines.append("  " + row(item, block["columns"]))
            if "nested" in block:
                for sub in get(item, block["nested"]["path"]) or []:
                    lines.append("      " + row(sub, block["nested"]["columns"]))
        if len(items) > MAX_ROWS:
            lines.append(f"  ... {len(items) - MAX_ROWS} more, use --json to see all")
    text = get(data, summary["text"]) if "text" in summary else None
    if text:
        lines += ["", re.sub(r"[\x00-\x08\x0b-\x1f\x7f-\x9f]", "", str(text))]
    return "\n".join(lines).strip() or "Nothing to summarize. Use --json to see the raw response."


# Exit codes: 0 ok, 1 the request failed, 2 bad usage or missing key.
def main(argv=None):
    opts = build_parser().parse_args(argv)
    try:
        request = build_request(opts)
        if opts.dry_run:
            print(f"{request['method']} {request['url']}")
            if not request["keyless"]:
                print(f"x-rapidapi-host: {request['host']}\nx-rapidapi-key: $RAPIDAPI_KEY")
            if request["body"]:
                print(f"content-type: application/json\n\n{json.dumps(request['body'])}")
            return 0
        key = os.environ.get("RAPIDAPI_KEY", "").strip()
        if not key and not request["keyless"]:
            raise UsageError("RAPIDAPI_KEY is not set. Get a key at https://rapidapi.com and export it, see the README.")
        data = send(request, key, opts.timeout)
    except UsageError as e:
        print(f"gc-api: {e}", file=sys.stderr)
        return 2
    except ApiError as e:
        print(f"gc-api: {e}", file=sys.stderr)
        return 1
    print(json.dumps(data, indent=2, ensure_ascii=False) if opts.as_json else summarize(opts.command, data))
    return 0


if __name__ == "__main__":
    # Piped output on Windows defaults to a legacy code page, which chokes on non-Latin page titles.
    sys.stdout.reconfigure(encoding="utf-8")
    sys.exit(main())
