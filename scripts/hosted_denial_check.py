"""Hosted denial checks. Run by a person who holds the sessions; nothing is stored.

Usage, from the repository root:
    python scripts/hosted_denial_check.py [--site https://d1sutx2ctjn8oe.cloudfront.net]

Part 1 needs no sign-in: every contract route must refuse missing and malformed tokens.
Part 2 asks for an access token per role (hidden prompt, press Enter to skip a role).
Get one in the signed-in browser console with:
    JSON.parse(sessionStorage[Object.keys(sessionStorage).find(k=>k.startsWith('oidc.user'))]).access_token
Tokens last about an hour, are kept in memory only and never written to the report.

Part 2 sends requests that SHOULD be refused: wrong role, wrong site, wrong shift, bad
headers and bad bodies. A 2xx or 5xx on any of them is a FAIL. A 400 or 422 where a 403 was
expected is INCONCLUSIVE, because validation ran before the permission check, so adjust the body.
The script compares a coordinator dashboard snapshot before and after to show nothing changed.
"""

import argparse, getpass, json, uuid, urllib.request, urllib.error
from pathlib import Path

parser = argparse.ArgumentParser()
parser.add_argument("--site", default="https://d1sutx2ctjn8oe.cloudfront.net")
parser.add_argument("--out", type=Path, default=Path("release/verification/denial_report.json"))
args = parser.parse_args()

ROLES = ["COORD", "VOL", "POINT", "SHELTER"]
FAKE_RUN = "R" + "0" * 32
rows = []


def call(api, method, path, token=None, body=None, shift=None, key=True, ctype="application/json", extra=None, raw=None):
    headers = {"Content-Type": ctype} if (body is not None or raw is not None) else {}
    if token:
        headers["Authorization"] = "Bearer " + token
    if shift:
        headers["X-Shift-Id"] = shift
    if key and method != "GET":
        headers["Idempotency-Key"] = str(uuid.uuid4())
    headers.update(extra or {})
    data = raw if raw is not None else (json.dumps(body).encode() if body is not None else None)
    req = urllib.request.Request(api + path, method=method, headers=headers, data=data)
    try:
        with urllib.request.urlopen(req, timeout=20) as r:
            return r.status, r.read()
    except urllib.error.HTTPError as e:
        return e.code, e.read()


def record(group, name, status, expected, note=""):
    if status in expected:
        verdict = "PASS"
    elif status in (400, 422) and expected <= {403, 404, 409}:
        verdict = "INCONCLUSIVE"
    else:
        verdict = "FAIL"
    rows.append(dict(group=group, check=name, status=status, expected=sorted(expected), verdict=verdict, note=note))
    print(f"{verdict:12} {status}  {group} · {name}")


config = json.loads(urllib.request.urlopen(args.site + "/public-config.json", timeout=20).read())
api = config["apiBaseUrl"]
spec = json.loads(Path("shared/openapi.yaml").read_text())

# Part 1: no sign-in needed.
for p, methods in spec["paths"].items():
    for m in methods:
        if m not in ("get", "post", "patch"):
            continue
        path = p.replace("{id}", "x").replace("{key}", str(uuid.uuid4()))
        body = {} if m != "get" else None
        record("no token", m.upper() + " " + p, call(api, m.upper(), path, body=body, shift="x")[0], {401})
for label, token in [("garbage token", "abc"), ("three-part garbage", "a.b.c"), ("empty bearer", " ")]:
    record("bad token", label, call(api, "GET", "/me", token=token)[0], {401})
record("bad token", "X-Demo-Actor without token", call(api, "GET", "/me", extra={"X-Demo-Actor": "V1"})[0], {401})

# Part 2: signed-in roles.
tokens = {}
print("\nPaste an access token per role. Input is hidden. Press Enter to skip.")
for role in ROLES:
    try:
        t = getpass.getpass(role + " token: ").strip()
    except EOFError:
        t = ""
    if t:
        tokens[role] = t

me = {}
for role, t in tokens.items():
    status, raw = call(api, "GET", "/me", token=t)
    if status != 200:
        record("setup", role + " GET /me", status, {200}, "token rejected or expired")
        continue
    d = json.loads(raw)["data"]
    if d.get("role") != role:
        record("setup", role + " token has role " + str(d.get("role")), 0, {1}, "wrong account for this role")
        continue
    me[role] = d

if me:
    shift = next(iter(me.values()))["shift"]
    print("\nShift", shift)

    def snapshot():
        t = me.get("COORD") and tokens["COORD"]
        if not t:
            return None
        s, raw = call(api, "GET", "/dashboard", token=t, shift=shift)
        if s != 200:
            return None
        d = json.loads(raw)
        d.pop("requestId", None)
        d.pop("serverTime", None)
        return json.dumps(d, sort_keys=True)

    before = snapshot()

    def attempt(role, name, method, path, body, expected={403}):
        if role not in me:
            return
        record("role denial", f"{role} {name}", call(api, method, path, token=tokens[role], body=body, shift=shift)[0], expected)

    own = {r: me[r]["scope"] for r in me}
    claim = dict(point="P4", need="S4~BLK", qty=1, sv=1, nv=1, vv=1)
    for r in ("COORD", "POINT", "SHELTER"):
        attempt(r, "claims a run", "POST", "/runs/claim", claim)
    for r in ("VOL", "POINT", "SHELTER"):
        attempt(r, "reconciles stock", "POST", "/stock/reconcile", dict(point="P4", sku="BLK", sv=1, counted=0, reason="VERIFIED_RECOUNT"))
        attempt(r, "registers a mapped site", "POST", "/mapped-points", dict(name="Denial probe", zone="Central", lat=28.65, lng=77.23))
    for r in ("VOL", "SHELTER", "COORD"):
        attempt(r, "recounts a point", "POST", "/stock/recount", dict(point="P4", sku="BLK", sv=1, counted=0))
    for r in ("VOL", "POINT", "COORD"):
        attempt(r, "opens a shelter need", "POST", "/needs", dict(site="S4", sku="BLK", total=1, E=1))
        attempt(r, "edits a shelter need", "PATCH", "/needs/S4~BLK", dict(total=1, nv=1, reason="RECONFIRM"))
    if "POINT" in me:
        other = "P4" if own["POINT"] != "P4" else "P3"
        attempt("POINT", "recounts another point (" + other + ")", "POST", "/stock/recount", dict(point=other, sku="BLK", sv=1, counted=0))
        attempt("POINT", "adds stock to another point (" + other + ")", "POST", "/stock", dict(point=other, sku="BLK", sv=1, qty=1))
    if "SHELTER" in me:
        other = "S4" if own["SHELTER"] != "S4" else "S3"
        attempt("SHELTER", "opens a need for another shelter (" + other + ")", "POST", "/needs", dict(site=other, sku="BLK", total=1, E=1))
        attempt("SHELTER", "edits another shelter's need (" + other + ")", "PATCH", "/needs/" + other + "~BLK", dict(total=1, nv=1, reason="RECONFIRM"))
    for r in me:
        for action in ("pickup", "deliver", "cancel", "expire"):
            attempt(r, action + " on a run it does not own", "POST", f"/runs/{FAKE_RUN}/{action}", dict(rv=1), {403, 404})

    # Shift, header and body handling, with any available token.
    role = next(iter(me))
    t = tokens[role]
    record("headers", "wrong shift id", call(api, "GET", "/runs", token=t, shift="T-not-a-shift")[0], {400, 403, 404, 409})
    record("headers", "missing shift id", call(api, "GET", "/runs", token=t)[0], {400})
    record("headers", "X-Demo-Actor header is refused", call(api, "GET", "/me", token=t, extra={"X-Demo-Actor": "V1"})[0], {403})
    record("headers", "missing Idempotency-Key", call(api, "POST", "/runs/claim", token=t, body=claim, shift=shift, key=False)[0], {400, 403})
    record("headers", "wrong content type", call(api, "POST", "/runs/claim", token=t, raw=b"x", shift=shift, ctype="text/plain")[0], {400})
    record("body", "unknown field", call(api, "POST", "/runs/claim", token=t, body=dict(claim, extra=1), shift=shift)[0], {422})
    record("body", "negative quantity", call(api, "POST", "/runs/claim", token=t, body=dict(claim, qty=-5), shift=shift)[0], {422})
    record("body", "oversized body (over 8 KB)", call(api, "POST", "/runs/claim", token=t, raw=b'{"a":"' + b"x" * 9000 + b'"}', shift=shift)[0], {400})
    record("body", "malformed JSON", call(api, "POST", "/runs/claim", token=t, raw=b"{not json", shift=shift)[0], {400})

    after = snapshot()
    if before and after:
        rows.append(dict(group="state", check="dashboard unchanged after all attempts", verdict="PASS" if before == after else "FAIL"))
        print(("PASS" if before == after else "FAIL").ljust(12), "state · dashboard unchanged after all attempts")

counts = {v: sum(r["verdict"] == v for r in rows) for v in ("PASS", "INCONCLUSIVE", "FAIL")}
print("\nSummary", counts)
args.out.parent.mkdir(parents=True, exist_ok=True)
args.out.write_text(json.dumps(dict(site=args.site, roles=sorted(me), summary=counts, rows=rows), indent=2))
print("Report written to", args.out, "(contains no tokens)")
raise SystemExit(1 if counts["FAIL"] else 0)
