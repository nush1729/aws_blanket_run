"""Pure scoped projections. Materialize a verified shift snapshot before calling."""

from .engine import DomainError, require, score, zones, pool, suggest, replan


def visible(r, actor):
    scope = actor["scopeId"]
    return {
        "COORD": True,
        "VOL": r["owner"] == scope,
        "POINT": r["point"] == scope,
        "SHELTER": scope + "~" + r["sku"] in r["visited"],
    }.get(actor["role"], False)


def read(s, path, a, q, now):
    require(a["enabled"], "FORBIDDEN", 403)
    sku = q.get("sku", "BLK")
    require(sku in s["catalog"], "INVALID_SKU", 400)
    if path == "me":
        return dict(
            role=a["role"],
            subject=a.get("sub"),
            scope=a["scopeId"],
            shift=s["shift"],
            profile=s["volunteers"].get(a["scopeId"]) if a["role"] == "VOL" else None,
        )
    scope = a["scopeId"]
    coord = a["role"] == "COORD"
    if path in ["collection-points", "shelters"]:
        require(
            "zone" not in q or q["zone"] in {x["zone"] for x in s["sites"].values()},
            "INVALID_ZONE",
            400,
        )
        return dict(
            items=[
                {
                    field: x[field]
                    for field in ("name", "id", "zone", "opens", "closes", "lat", "lng")
                    if field in x
                    and (
                        field not in ("lat", "lng")
                        or coord
                        or a["role"] == "VOL"
                        or scope == k
                    )
                }
                for k, x in s["sites"].items()
                if k.startswith("P" if path == "collection-points" else "S")
                and ("zone" not in q or q["zone"] == x["zone"])
            ]
        )
    if path == "dashboard":
        require(coord, "FORBIDDEN", 403)
        stocks = [st for st in s["stocks"].values() if st["sku"] == sku]
        runs = [r for r in s["runs"].values() if r["sku"] == sku]
        if "poolNeed" in q:
            return pool(s, q["poolNeed"], now)
        zone_rows = zones(s, sku, now)
        for name in sorted(
            {site["zone"] for site in s["sites"].values()}
            - {z["zone"] for z in zone_rows}
        ):
            zone_rows.append(
                dict(
                    zone=name,
                    sku=sku,
                    reportedNeeds=0,
                    target=0,
                    received=0,
                    held=0,
                    onboardAssigned=0,
                    open=0,
                    activeRuns=0,
                    staleCount=0,
                )
            )
        return dict(
            sku=sku,
            zones=zone_rows,
            fleet=[
                dict(
                    id=k,
                    **v,
                    offers=suggest(
                        s, dict(role="VOL", scopeId=k, enabled=True), now, sku
                    )
                )
                for k, v in s["volunteers"].items()
            ],
            pools={
                k: pool(s, k, now) for k, n in s["needs"].items() if n["sku"] == sku
            },
            sites=[
                {
                    k: row[k]
                    for k in (
                        "name",
                        "id",
                        "zone",
                        "opens",
                        "closes",
                        "hub",
                        "lat",
                        "lng",
                    )
                    if k in row
                }
                for row in s["sites"].values()
            ],
            free=sum(st["F"] for st in stocks if not st["frozen"]),
            reserved=sum(st["R"] for st in stocks),
            carried=sum(st["C"] for st in stocks),
            received=sum(st["D"] for st in stocks),
            unassigned=sum(r["u"] for r in runs),
            incidents=sum(r["state"] == "INCIDENT" for r in runs),
        )
    if path in ("stock", "needs"):
        field, role, table = (
            ("point", "POINT", "stocks")
            if path == "stock"
            else ("site", "SHELTER", "needs")
        )
        require(
            coord or a["role"] == role and q.get(field, scope) == scope,
            "FORBIDDEN",
            403,
        )
        rows = [
            dict(x)
            for x in s[table].values()
            if (coord or x[field] == scope)
            and q.get(field, x[field]) == x[field]
            and q.get("sku", x["sku"]) == x["sku"]
        ]
        if path == "needs":
            for n in rows:
                n.update(U=score(n, now), stale=now - n["confirmedAt"] > 7200)
            rows.sort(key=lambda n: -n["U"])
        return dict(items=rows)
    if path == "volunteers/assignments":
        reasons = {}
        return dict(offers=suggest(s, a, now, sku, reasons), reasons=reasons)
    if path == "events":
        require(coord, "FORBIDDEN", 403)
        limit = q.get("limit", "20")
        require(limit.isdigit() and 1 <= int(limit) <= 50, "LIMIT", 400)
        require("cursor" not in q, "INVALID_CURSOR", 400)
        events = [
            e for e in s["events"] if "sku" not in q or e.get("sku") in (sku, "ALL")
        ]
        return dict(items=events[: int(limit)], next=None)
    if path.startswith("commands/"):
        receipt = s["receipts"].get((a["sub"], path[9:]))
        require(receipt, "UNKNOWN", 404)
        return dict(committed=True, status=receipt[1], result=receipt[2])
    if path == "runs" or path.startswith("runs/"):
        require(
            q.get("state", "CLAIMED")
            in {
                "CLAIMED",
                "IN_TRANSIT",
                "RETURNING",
                "CLOSED",
                "INCIDENT",
                "EXPIRED",
                "CANCELLED",
            },
            "INVALID_STATE",
            400,
        )
        runs = [
            r
            for r in s["runs"].values()
            if visible(r, a)
            and q.get("state", r["state"]) == r["state"]
            and q.get("sku", r["sku"]) == r["sku"]
        ]
        if a["role"] == "SHELTER":

            def project(r):
                key = scope + "~" + r["sku"]
                leg = next((k for k in r["visited"] if k in r["legs"]), None)
                return dict(
                    id=r["id"],
                    v=r["v"],
                    state=r["state"],
                    point=r["point"],
                    sku=r["sku"],
                    legs={key: r["legs"][key]} if leg == key else {},
                    held=r["held"] if leg == key else 0,
                    expiry=r["expiry"],
                )

            runs = [project(r) for r in runs]
        if path == "runs":
            return dict(items=runs)
        if path.endswith("/replan"):
            return dict(offers=replan(s, a, path.split("/")[1], q.get("from"), now))
        for r in runs:
            if r["id"] == path[5:]:
                return r
    raise DomainError(404, "NOT_FOUND")
