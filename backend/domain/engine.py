"""Pure shift decisions. All times are UTC seconds supplied by the caller."""

from copy import deepcopy
import math, unicodedata

TERMINAL = {"CLOSED", "CANCELLED", "EXPIRED"}


class DomainError(Exception):
    def __init__(self, status, code, message="", details=None):
        self.status, self.code, self.message, self.details = (
            status,
            code,
            message or code.replace("_", " ").capitalize(),
            details or {},
        )
        super().__init__(self.message)


def require(ok, code="STALE", status=409):
    if not ok:
        raise DomainError(status, code)


def score(n, now):
    remaining = n["T"] - n["Y"]
    return (
        30 * remaining / max(1, n["T"])
        + 25 * n["E"]
        + 10 * n["V"]
        + 25 * min(1, (now - n["opened"]) / 43200)
        + 10 * min(1, remaining / (40 if n["sku"] == "BLK" else 10))
    )


def links(s, k):
    return [r for r in s["runs"].values() if k in r["legs"]]


def zones(s, sku, now):
    rows = {}
    for n in s["needs"].values():
        if n["sku"] != sku or not n["T"]:
            continue
        zone = n["zone"]
        z = rows.setdefault(
            zone,
            dict(
                zone=zone,
                sku=sku,
                reportedNeeds=0,
                target=0,
                received=0,
                held=0,
                onboardAssigned=0,
                open=0,
                activeRuns=set(),
                staleCount=0,
            ),
        )
        for name, key in zip(
            ["target", "received", "held", "onboardAssigned", "open"], "TYHBG"
        ):
            z[name] += n[key]
        z["reportedNeeds"] += 1
        z["staleCount"] += int(now - n["confirmedAt"] > 7200)
        z["activeRuns"].update(r["id"] for r in links(s, n["id"]))
    for z in rows.values():
        z["activeRuns"] = len(z["activeRuns"])
    return list(rows.values())


def distance_km(a, b):
    lat1, lat2 = map(math.radians, (a["lat"], b["lat"]))
    h = (
        math.sin((lat2 - lat1) / 2) ** 2
        + math.cos(lat1)
        * math.cos(lat2)
        * math.sin(math.radians(b["lng"] - a["lng"]) / 2) ** 2
    )
    return 12742 * math.asin(math.sqrt(min(1, h)))


def travel_time(s, start, site):
    a, b = s["sites"].get(start, {}), s["sites"].get(site, {})
    if "lat" in a or "lat" in b:
        if "lat" not in a or "lat" not in b:
            return None
        if start == site:
            return 0
        return max(1, math.ceil(distance_km(a, b) * 1.35 * 60 / 20))

    def node(key):
        return s["sites"].get(key, {}).get("hub", key)

    return s["matrix"].get(node(start) + "-" + node(site))


def finish(s, start, stops, now, end):
    for site in stops:
        travel = travel_time(s, start, site)
        window = s["sites"][site]
        if type(travel) != int or travel < 0:
            return None
        now = max(window["opens"], now + 60 * travel) + 240
        if now > min(end, window["closes"]):
            return None
        start = site
    return now


def eligible(s, k, sku, now):
    n = s["needs"][k]
    return (
        n["sku"] == sku
        and n["G"] > 0
        and now - n["confirmedAt"] <= 7200
        and len(links(s, k)) < 4
    )


def suggest(
    snapshot: dict, actor: dict, now: int, sku="BLK", reasons=None
) -> list[dict]:
    s = snapshot
    require(actor["role"] == "VOL" and actor["enabled"], "FORBIDDEN", 403)
    v = s["volunteers"][actor["scopeId"]]
    p = v["point"]
    st = s["stocks"].get(p + "~" + sku)

    def skip(code):
        if reasons is not None:
            reasons[code] = reasons.get(code, 0) + 1

    cost = s.get("slotCosts", {}).get(sku, 1)
    if v["run"] or not v.get("available", True):
        skip("BUSY" if v["run"] else "OFF_DUTY")
        return []
    if not st or st["frozen"] or not st["F"]:
        skip("FROZEN" if st and st["frozen"] else "NO_STOCK")
        return []
    if not v.get("slots") or cost <= 0 or v["slots"] < cost:
        skip("CAPACITY")
        return []
    coverage = {z["zone"]: z for z in zones(s, sku, now)}
    out = []
    for k, n in s["needs"].items():
        if n["sku"] != sku:
            continue
        if not eligible(s, k, sku, now):
            skip(
                "COVERED"
                if not n["G"]
                else "STALE" if now - n["confirmedAt"] > 7200 else "LINK_LIMIT"
            )
            continue
        t = finish(s, p, [p, n["site"]], now, v["end"])
        if not t or s["sites"][p]["opens"] + 240 >= now + 1800:
            skip("NO_ROUTE" if travel_time(s, p, n["site"]) is None else "WINDOW")
            continue
        q = min(st["F"], n["G"], v["slots"] // cost)
        z = coverage[n["zone"]]
        wait = (now - n["opened"]) // 3600
        out.append(
            dict(
                point=p,
                need=k,
                max=q,
                sv=st["v"],
                nv=n["v"],
                vv=v["v"],
                minutes=(t - now + 59) // 60,
                U=score(n, now),
                steps=[
                    dict(kind="PICKUP", site=p, qty=q),
                    dict(kind="DROP", site=n["site"], qty=q),
                ],
                plannedSlots=q * cost,
                approvedSlots=v["slots"],
                finishAt=t,
                timeSource="PIN_ESTIMATE" if "lat" in s["sites"][p] else "SYNTHETIC",
                **(
                    dict(
                        distanceKm=round(
                            distance_km(s["sites"][p], s["sites"][n["site"]]), 2
                        )
                    )
                    if "lat" in s["sites"][p]
                    else {}
                ),
                zone=n["zone"],
                served=z["target"] > z["open"],
                fraction=1 - n["G"] / n["T"],
                opened=n["opened"],
                reasons=[
                    {1: "Outdoor", 0.6: "Partly sheltered", 0: "Indoor"}[n["E"]],
                    f"{wait} h waiting",
                    str(n["G"]) + " open",
                ],
            )
        )
    for a in out:
        if a["served"] and any(
            not b["served"] and a["U"] // 10 == b["U"] // 10 for b in out
        ):
            a["reasons"].append("Unserved zone also available")
    return sorted(
        out,
        key=lambda a: (
            -(a["U"] // 10),
            a["served"],
            a["fraction"],
            a["opened"],
            -a["max"],
            a["minutes"],
            a["need"],
        ),
    )[:3]


def replan(
    snapshot: dict, actor: dict, run_id: str, from_site: str, now: int
) -> list[dict]:
    s = snapshot
    r = s["runs"].get(run_id)
    require(
        r
        and actor["enabled"]
        and actor["role"] == "VOL"
        and r["owner"] == actor["scopeId"],
        "NOT_FOUND",
        404,
    )
    require(r["state"] == "IN_TRANSIT" and r["u"] and not r["returnDue"], "NO_SURPLUS")
    require(from_site == r["anchor"], "ROUTE_STALE")
    if len(r["legs"]) >= 2:
        return []
    end = s["volunteers"][r["owner"]]["end"]
    stops = [k.split("~")[0] for k in r["visited"] if k in r["legs"]]
    start = from_site
    base = finish(s, start, stops, now, end)
    if not base:
        return []
    out = []
    for k, n in s["needs"].items():
        if k in r["visited"] or not eligible(s, k, r["sku"], now):
            continue
        t = finish(s, start, stops + [n["site"]], now, end)
        if t:
            out.append(
                dict(
                    target=k,
                    qty=min(r["u"], n["G"]),
                    extraMin=(t - base) // 60,
                    rv=r["v"],
                    nv=n["v"],
                    routeRev=r["routeRev"],
                )
            )
    return sorted(out, key=lambda a: (a["extraMin"], a["target"]))


def check_invariants(snapshot: dict) -> None:
    s = snapshot

    def valid(ok):
        if not ok:
            raise ValueError("Ledger mismatch")

    for st in s["stocks"].values():
        runs = [r for r in s["runs"].values() if r["stock"] == st["id"]]
        valid(
            all(type(st[i]) == int and st[i] >= 0 for i in "IFRCDQJL")
            and st["I"] + st["J"] == sum(st[i] for i in "FRCDQL")
        )
        for key, field in zip("RCD", ["held", "c", "received"]):
            valid(st[key] == sum(r[field] for r in runs))
    for k, n in s["needs"].items():
        active = links(s, k)
        valid(
            len(active) <= 4
            and n["G"] == n["T"] - n["Y"] - n["H"] - n["B"]
            and min(n[i] for i in "GYHB") >= 0
        )
        valid(n.get("links", {}) == {r["id"]: r["legs"][k] for r in active})
        valid(n["H"] == sum(r["legs"][k] for r in active if r["held"]))
        valid(n["B"] == sum(r["legs"][k] for r in active if not r["held"]))
    for sku in s["catalog"]:
        valid(
            sum(st["D"] for st in s["stocks"].values() if st["sku"] == sku)
            == sum(n["Y"] for n in s["needs"].values() if n["sku"] == sku)
        )
    for r in s["runs"].values():
        v = s["volunteers"][r["owner"]]
        valid(
            len(r["legs"]) <= 2
            and all(k in s["needs"] and q > 0 for k, q in r["legs"].items())
        )
        valid(
            0 <= r["u"] <= r["c"]
            and (r["c"] + r["held"]) * s.get("slotCosts", {}).get(r["sku"], 1)
            <= v["slots"]
            and r["c"] + r["held"] == sum(r["legs"].values()) + r["u"]
        )
        valid(r["picked"] == r["received"] + r["returned"] + r["c"])
        valid((v["run"] == r["id"]) == (r["state"] not in TERMINAL))
    for key, v in s["volunteers"].items():
        if v["run"]:
            valid(s["runs"][v["run"]]["owner"] == key)


def decide(snapshot: dict, command: dict, actor: dict, now: int) -> dict:
    # Reject corrupt input before deriving any new balances.
    check_invariants(snapshot)
    s = deepcopy({k: v for k, v in snapshot.items() if k not in ("events", "receipts")})
    role, a = actor["role"], actor["scopeId"]
    require(actor["enabled"], "FORBIDDEN", 403)
    require(command["shift"] == s["shift"], "SHIFT_CHANGED")
    path = command["path"].strip("/").split("/")
    b = command["body"]
    for field in ("sv", "nv", "vv", "rv", "routeRev", "qty", "actual", "total"):
        if field in b:
            require(type(b[field]) is int and b[field] >= 0, "INVALID_FIELDS", 422)
    for field in ("qty", "actual", "total"):
        if field in b:
            require(
                int(not (field == "total" and len(path) == 2 or path[-1] == "deliver"))
                <= b[field]
                <= 500,
                "INVALID_COUNT",
                422,
            )
    if path[-1] == "deliver" and b.get("actual") == 0:
        require(b.get("reason"), "REASON_REQUIRED", 422)
    action = (
        "availability"
        if path == ["volunteers", "me"]
        else (
            path[-1]
            if path[0] in ("runs", "stock") or len(path) == 1
            else "edit" if path[0] == "needs" else "freeze"
        )
    )
    require(
        command["method"]
        == ("PATCH" if action in ("edit", "availability") else "POST"),
        "METHOD",
        400,
    )

    def permit(ok):
        require(ok, "FORBIDDEN", 403)

    def version(row, key):
        require(row["v"] == b[key])

    def release(r, state):
        r["state"] = state
        s["volunteers"][r["owner"]]["run"] = None

    def detach(r, k, q):
        require(r["state"] in ["CLAIMED", "IN_TRANSIT"], "INCIDENT")
        st = s["stocks"][r["stock"]]
        n = s["needs"][k]
        if r["held"]:
            st["F"] += q
            st["R"] -= q
            r["held"] -= q
            n["H"] -= q
            if not r["held"]:
                release(r, "CANCELLED")
        else:
            n["B"] -= q
            r["u"] += q
        r["legs"][k] -= q
        if not r["legs"][k]:
            del r["legs"][k]
        r["routeRev"] += 1

    result = {}
    rid = None
    if action in ("mapped-points", "shelters"):
        permit(role == "COORD")

        def clean(value, limit):
            text = unicodedata.normalize("NFC", " ".join(value.split()))
            require(
                2 <= len(text) <= limit
                and text[0].isalnum()
                and all(
                    c.isalnum()
                    or unicodedata.category(c).startswith("M")
                    or c in " .,-'()&/"
                    for c in text
                ),
                "INVALID_SITE_LABEL",
                422,
            )
            return text

        name, zone = clean(b["name"], 60), clean(b["zone"], 40)
        require(
            all(
                site["name"].casefold() != name.casefold()
                for site in s["sites"].values()
            ),
            "NAME_TAKEN",
        )
        require(
            all(
                type(b[k]) in (float, int) and abs(b[k]) <= limit
                for k, limit in [("lat", 85), ("lng", 180)]
            )
            and (b["lat"] or b["lng"]),
            "INVALID_COORDINATES",
            422,
        )
        prefix = "P" if action == "mapped-points" else "S"
        require(
            not any(
                k.startswith(prefix) and "lat" in row and distance_km(row, b) < 0.001
                for k, row in s["sites"].items()
            ),
            "DUPLICATE_LOCATION",
        )
        pid = next(
            (
                prefix + str(i)
                for i in range(6, 1000)
                if prefix + str(i) not in s["sites"]
            ),
            None,
        )
        require(pid, "SITE_LIMIT")
        result = s["sites"][pid] = dict(
            id=pid,
            name=name,
            zone=zone,
            lat=b["lat"],
            lng=b["lng"],
            opens=now,
            closes=now + 7200,
            v=0,
        )
        if prefix == "P":
            for sku in s["catalog"]:
                key = pid + "~" + sku
                s["stocks"][key] = dict(
                    id=key,
                    point=pid,
                    sku=sku,
                    v=0,
                    frozen=False,
                    **dict.fromkeys("IFRCDQJL", 0),
                )
    elif action == "collection-points":
        permit(role == "COORD")
        name = " ".join(b["name"].split())
        require(
            2 <= len(name) <= 40 and all(c.isalnum() or c in " .-'" for c in name),
            "INVALID_NAME",
            422,
        )
        require(
            all(
                row["name"].casefold() != name.casefold() for row in s["sites"].values()
            ),
            "NAME_TAKEN",
        )
        hub = b["point"]
        require(
            hub in {"P1", "P2", "P3", "P4", "P5"} and hub in s["sites"],
            "UNKNOWN_HUB",
            422,
        )
        require(s["sites"][hub]["closes"] > now, "WINDOW")
        pid = next((f"P{i}" for i in range(6, 10) if f"P{i}" not in s["sites"]), None)
        require(pid, "POINT_LIMIT")
        result = s["sites"][pid] = dict(
            s["sites"][hub], id=pid, name=name, hub=hub, v=0
        )
        for sku in s["catalog"]:
            key = pid + "~" + sku
            s["stocks"][key] = dict(
                id=key,
                point=pid,
                sku=sku,
                v=0,
                frozen=False,
                **dict.fromkeys("IFRCDQJL", 0),
            )
    elif action == "availability":
        permit(role == "VOL")
        v = s["volunteers"][a]
        version(v, "vv")
        require(not v["run"], "BUSY")
        require(type(b["available"]) == bool, "INVALID_FIELDS", 422)
        if "point" in b:
            require(
                b["point"] in s["sites"] and b["point"].startswith("P"),
                "UNKNOWN_POINT",
                422,
            )
            v["point"] = b["point"]
        require(not b["available"] or now < v["end"], "SHIFT_ENDED")
        v.update(available=b["available"], v=v["v"] + 1)
        result = v
    elif action in ("recount", "reconcile"):
        permit(
            (action == "recount" and role == "POINT" and a == b["point"])
            or (action == "reconcile" and role == "COORD")
        )
        st = s["stocks"].get(b["point"] + "~" + b["sku"])
        require(st, "NOT_FOUND", 404)
        version(st, "sv")
        require(st["frozen"], "NOT_FROZEN")
        count = b["counted"]
        require(type(count) == int and 0 <= count <= 1000000, "INVALID_COUNT", 422)
        if action == "recount":
            st.update(recount=count, recountVersion=st["v"] + 1)
        else:
            require(
                st.get("recountVersion") == st["v"]
                and st.get("recount") == count
                and b.get("reason") == "VERIFIED_RECOUNT",
                "RECOUNT_REQUIRED",
            )
            require(count >= st["R"], "RELEASE_HOLDS_FIRST")
            change = count - st["F"] - st["R"]
            st["J"] += max(change, 0)
            st["L"] += max(-change, 0)
            st.update(F=count - st["R"], frozen=False)
            for key in ("counted", "expected", "recount", "recountVersion"):
                st.pop(key, None)
        result = st
    elif action in ("stock", "freeze"):
        permit(
            role == "POINT"
            and a == b["point"]
            or role == "COORD"
            and action == "freeze"
        )
        stock = b["point"] + "~" + b["sku"]
        require(b["point"] in s["sites"] and b["sku"] in s["catalog"], "NOT_FOUND", 404)
        if stock not in s["stocks"]:
            require(action == "stock", "NOT_FOUND", 404)
            s["stocks"][stock] = dict(
                id=stock,
                point=b["point"],
                sku=b["sku"],
                v=0,
                frozen=False,
                **dict.fromkeys("IFRCDQJL", 0),
            )
        st = s["stocks"][stock]
        version(st, "sv")
        if action == "freeze":
            require(not st["frozen"], "FROZEN")
            if "counted" in b:
                require(
                    role == "POINT"
                    and type(b["counted"]) is int
                    and 0 <= b["counted"] < st["F"] + st["R"],
                    "INVALID_SHORTAGE",
                    422,
                )
                st.update(counted=b["counted"], expected=st["F"] + st["R"])
            st["frozen"] = True
        else:
            require(not st["frozen"], "FROZEN")
            st["I"] += b["qty"]
            st["F"] += b["qty"]
        result = st
    elif action == "needs":
        permit(role == "SHELTER" and b["site"] == a)
        k = a + "~" + b["sku"]
        require(k not in s["needs"], "DUPLICATE_NEED")
        result = s["needs"][k] = dict(
            id=k,
            site=a,
            sku=b["sku"],
            zone=s["sites"][a]["zone"],
            T=b["total"],
            H=0,
            B=0,
            Y=0,
            G=b["total"],
            v=0,
            E=b["E"],
            V=b.get("V", 0.5),
            opened=now,
            confirmedAt=now,
            totalEditCount=0,
            previousTotal=None,
        )
    elif action == "edit":
        k = path[1]
        permit(role == "SHELTER" and k.startswith(a + "~"))
        require(k in s["needs"], "NOT_FOUND", 404)
        n = s["needs"][k]
        version(n, "nv")
        total = b["total"]
        require(total >= n["Y"], "BELOW_RECEIVED", 422)
        excess = max(0, n["Y"] + n["H"] + n["B"] - total)
        result = dict(detached=excess, T=total, v=n["v"] + 1)
        for r in sorted(
            links(s, k), key=lambda r: (not r["held"], -r["created"], r["id"])
        ):
            if not excess:
                break
            q = min(excess, r["legs"][k])
            detach(r, k, q)
            excess -= q
        if total != n["T"]:
            if n["T"] == n["Y"]:
                n["opened"] = now
            n["previousTotal"] = n["T"]
            n["totalEditCount"] += 1
        n.update(T=total, confirmedAt=now, v=n["v"] + 1)
    elif action == "claim":
        permit(role == "VOL")
        k = b["need"]
        q = b["qty"]
        v = s["volunteers"][a]
        require(not v["run"], "BUSY")
        offer = next(
            (
                o
                for o in suggest(s, actor, now, k.split("~")[1])
                if o["need"] == k and o["point"] == b["point"]
            ),
            None,
        )
        require(offer and offer["sv"] == b["sv"], "STOCK_CHANGED")
        require(offer["nv"] == b["nv"], "GAP_CHANGED")
        require(offer["vv"] == b["vv"] and 0 < q <= offer["max"], "CAPACITY")
        rid = command["runId"]
        require(rid not in s["runs"], "DUPLICATE")
        v["run"] = rid
        sku = s["needs"][k]["sku"]
        stock = v["point"] + "~" + sku
        st = s["stocks"][stock]
        st["F"] -= q
        st["R"] += q
        s["needs"][k]["H"] += q
        r = s["runs"][rid] = dict(
            id=rid,
            v=0,
            state="CLAIMED",
            owner=a,
            point=v["point"],
            stock=stock,
            sku=sku,
            legs={k: q},
            anchor=k.split("~")[0],
            visited=[k],
            held=q,
            c=0,
            u=0,
            routeRev=1,
            created=now,
            expiry=now + 1800,
            picked=0,
            received=0,
            returned=0,
            returnDue=0,
        )
        result["free"] = st["F"]
    else:
        rid = path[1]
        r = s["runs"].get(rid)
        require(r, "NOT_FOUND", 404)
        owner = role == "VOL" and r["owner"] == a
        point = role == "POINT" and r["point"] == a
        shelter = role == "SHELTER" and a + "~" + r["sku"] in r["legs"]
        permit(
            {
                "incident": owner or point or shelter or role == "COORD",
                "expire": role == "COORD",
                "cancel": owner or role == "COORD",
                "deliver": shelter,
                "pickup": point,
                "return": point,
            }.get(action, owner)
        )
        version(r, "rv")
        st = s["stocks"][r["stock"]]
        state = r["state"]
        legs = r["legs"]
        k = next((key for key in r["visited"] if key in legs), None)
        require(state not in TERMINAL | {"INCIDENT"}, "TERMINAL")
        if action == "incident":
            r.update(previousState=state, state="INCIDENT", reason=b["reason"])
        elif action in ("expire", "cancel", "pickup"):
            require(state == "CLAIMED", "ALREADY_PICKED")
            h = r["held"]
            n = s["needs"][k]
            if action == "pickup":
                q = b["actual"]
                require(now < r["expiry"], "EXPIRED")
                require(0 < q <= h, "OVER_HOLD", 422)
                require(not st["frozen"], "FROZEN")
                require(
                    now - n["confirmedAt"] <= 7200
                    and finish(
                        s,
                        r["point"],
                        [r["point"], n["site"]],
                        now,
                        s["volunteers"][r["owner"]]["end"],
                    ),
                    "INFEASIBLE",
                )
                st["R"] -= h
                st["F"] += h - q
                st["C"] += q
                n["H"] -= h
                n["B"] += q
                legs[k] = q
                r.update(held=0, c=q, picked=q, state="IN_TRANSIT")
            else:
                require(action != "expire" or now >= r["expiry"], "NOT_DUE")
                r["reason"] = b.get("reason", "EXPIRED")
                detach(r, k, h)
                result["released"] = h
                if now >= r["expiry"]:
                    r["state"] = "EXPIRED"
        elif action == "return":
            require(state == "RETURNING", "NO_RETURN")
            q = b["qty"]
            require(0 < q <= r["u"], "OVER_LOAD", 422)
            st["C"] -= q
            st["F" if b["condition"] == "GOOD" else "Q"] += q
            r["c"] -= q
            r["u"] -= q
            r["returned"] += q
            r["returnDue"] = r["u"]
        else:
            require(state == "IN_TRANSIT", "NO_LOAD")
            if action == "deliver":
                require(k == b["need"] == a + "~" + r["sku"], "WRONG_STOP")
                q = b["actual"]
                require(0 <= q <= legs[k], "OVER_LEG", 422)
                n = s["needs"][k]
                n["Y"] += q
                n["B"] -= legs[k]
                st["C"] -= q
                st["D"] += q
                r["u"] += legs.pop(k) - q
                r["c"] -= q
                r["received"] += q
                r["anchor"] = a
                r["routeRev"] += 1
            elif action == "return-plan":
                for key in list(legs):
                    detach(r, key, legs[key])
                r.update(
                    state="RETURNING",
                    returnDue=r["u"],
                    reason=b.get("reason", "SHIFT_END"),
                )
            elif action in ("accept-route", "decline-route"):
                require(b["routeRev"] == r["routeRev"], "ROUTE_STALE")
                offer = next(
                    (
                        o
                        for o in replan(s, actor, rid, b.get("from", r["anchor"]), now)
                        if o["target"] == b["target"]
                    ),
                    None,
                )
                require(
                    offer
                    or (
                        action == "decline-route"
                        and b["target"] in s["needs"]
                        and b["target"] not in r["visited"]
                    ),
                    "INFEASIBLE",
                )
                if action == "decline-route":
                    r["returnDue"] = r["u"]
                else:
                    require(
                        b["nv"] == offer["nv"] and b["qty"] == offer["qty"],
                        "ROUTE_STALE",
                    )
                    k = b["target"]
                    legs[k] = b["qty"]
                    r["u"] -= b["qty"]
                    s["needs"][k]["B"] += b["qty"]
                    r["visited"].append(k)
                r["routeRev"] += 1
            else:
                raise DomainError(404, "NOT_FOUND")
        if state in ("IN_TRANSIT", "RETURNING") and not r["c"]:
            release(r, "CLOSED")
            r["outcome"] = (
                "MIXED"
                if r["received"] and r["returned"]
                else "DELIVERED" if r["received"] else "RETURNED"
            )
    for n in s["needs"].values():
        n["links"] = {run["id"]: run["legs"][n["id"]] for run in links(s, n["id"])}
        n["G"] = n["T"] - n["Y"] - n["H"] - n["B"]
    check_invariants(s)
    writes = []
    expected = []
    for entity in ["sites", "stocks", "needs", "volunteers", "runs"]:
        for key, row in s[entity].items():
            old = snapshot[entity].get(key, {})
            ref = dict(entity=entity, id=key, v=old.get("v", 0))
            # Ranking is advisory. Pin quantities, membership links, capacity and timing
            # of the chosen path only. The adapter also pins shift/matrix and actor.
            dependency = (
                (
                    entity == "sites"
                    and (
                        key == b.get("point")
                        or key == b.get("site")
                        or rid
                        and key
                        in [
                            r["point"],
                            r["anchor"],
                            *[k.split("~")[0] for k in r["visited"]],
                        ]
                    )
                )
                or (rid and entity == "volunteers" and key == r["owner"])
                or (entity == "runs" and action == "edit" and path[1] in row["legs"])
                or (rid and entity == "needs" and key in r["legs"])
            )
            if row != old or dependency:
                expected.append(ref)
            if row != old:
                row["v"] = ref["v"] + 1
                writes.append(dict(entity=entity, id=key, row=row))
    if rid:
        result.update(r, run=rid, rv=r["v"])
    event = dict(
        type=action.upper(),
        run=rid,
        at=now,
        actor=a,
        body=b,
        routeRev=result.get("routeRev"),
        changes=[
            dict(
                entity=w["entity"],
                id=w["id"],
                v=w["row"]["v"],
                before={
                    k: v
                    for k, v in snapshot[w["entity"]].get(w["id"], {}).items()
                    if k
                    in (
                        "T",
                        "legs",
                        "F",
                        "R",
                        "C",
                        "D",
                        "c",
                        "u",
                        "state",
                        "frozen",
                        "recount",
                        "J",
                        "L",
                    )
                },
                after={
                    k: v
                    for k, v in w["row"].items()
                    if k
                    in (
                        "T",
                        "legs",
                        "F",
                        "R",
                        "C",
                        "D",
                        "c",
                        "u",
                        "state",
                        "frozen",
                        "recount",
                        "J",
                        "L",
                    )
                },
            )
            for w in writes
        ],
        before=snapshot["runs"].get(rid, {}).get("legs"),
        after=s["runs"].get(rid, {}).get("legs"),
    )
    return dict(
        expected=expected,
        writes=writes,
        event=event,
        status=(
            201
            if action
            in ("claim", "needs", "collection-points", "mapped-points", "shelters")
            or action == "stock"
            and b["sv"] == 0
            else 200
        ),
        result=result,
    )


def pool(snapshot, need, now):
    require(need in snapshot["needs"], "NOT_FOUND", 404)
    row = snapshot["needs"][need]
    left = row["G"]
    choices = []
    used = set()
    # Prefer sources with smaller holdings before opening another depot.
    for alias, v in sorted(
        snapshot["volunteers"].items(), key=lambda pair: (pair[1]["slots"], pair[0])
    ):
        if not left or v["point"] in used:
            continue
        offers = suggest(
            snapshot, dict(scopeId=alias, role="VOL", enabled=True), now, row["sku"]
        )
        for offer in offers:
            if offer["need"] != need:
                continue
            qty = min(left, offer["max"])
            choices.append(dict(point=v["point"], volunteer=alias, qty=qty))
            left -= qty
            used.add(v["point"])
    return dict(proposed=choices, remaining=left, reservedByPreview=0)
