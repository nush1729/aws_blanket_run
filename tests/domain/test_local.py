from concurrent.futures import ThreadPoolExecutor
import time
from uuid import uuid4
import pytest
from fastapi.testclient import TestClient
from backend.local import mock_api as api
from backend.domain.engine import check_invariants


@pytest.fixture(autouse=True)
def reset():
    api.store = api.seed(int(time.time()))
    yield
    check_invariants(api.store)


def send(actor, path, body, key=None, status=200):
    with TestClient(api.app) as client:
        r = client.request(
            "PATCH" if path.startswith("needs/") else "POST",
            "/v1/" + path,
            json=body,
            headers={
                "X-Demo-Actor": actor,
                "X-Shift-Id": api.store["shift"],
                "Idempotency-Key": key or str(uuid4()),
            },
        )
        if status:
            assert r.status_code == status, r.text
        return r


def claim(actor="V4", q=30, **kwargs):
    return send(
        actor,
        "runs/claim",
        dict(point="P1", need="S1~BLK", qty=q, nv=1, vv=1, sv=1),
        **kwargs,
    )


def test_claim_race():
    with ThreadPoolExecutor(2) as pool:
        results = list(pool.map(lambda a: claim(a, 20, status=None), ["V1", "V6"]))
    assert sorted(r.status_code for r in results) == [201, 409]
    assert (
        next(r for r in results if r.status_code == 409).json()["offers"][0]["max"]
        == 10
    )
    assert len(api.store["events"]) == 1


def test_claim_replay():
    key = str(uuid4())
    a = claim(key=key, status=201)
    assert a.json()["data"] == claim(key=key, status=201).json()["data"]
    claim(q=20, key=key, status=409)
    assert len(api.store["events"]) == 1
    send("V1", "stock", dict(point="P1", sku="BLK", sv=2, qty=5), status=403)


@pytest.mark.parametrize("accept", [True, False])
def test_pickup_shrink_route_return(accept):
    path = "runs/" + claim(status=201).json()["data"]["run"] + "/"
    send("V4", path + "pickup", dict(rv=1, actual=30), status=403)
    send("P1", path + "pickup", dict(rv=1, actual=30))
    send("S1", "needs/S1~BLK", dict(nv=3, total=10, reason="EXTERNAL_SUPPLY"))
    r = next(iter(api.store["runs"].values()))
    assert (r["c"], r["u"]) == (30, 20)
    b = dict(rv=3, routeRev=2, target="S2~BLK")
    if accept:
        send("V4", path + "accept-route", {**b, "from": "S1", "qty": 20, "nv": 1})
    else:
        send("V4", path + "decline-route", dict(b, reason="SHIFT_END"))
    send("S1", path + "deliver", dict(rv=4, need="S1~BLK", actual=10))
    if accept:
        send("S2", path + "deliver", dict(rv=5, need="S2~BLK", actual=20))
    else:
        send("V4", path + "return-plan", dict(rv=5, reason="SHIFT_END"))
        send("P1", path + "return", dict(rv=6, qty=20, condition="GOOD"))
    st = api.store["stocks"]["P1~BLK"]
    assert (st["D"], st["F"]) == ((30, 0) if accept else (10, 20))
    assert api.store["volunteers"]["V4"]["run"] is None


def test_expiry():
    api.store = api.seed(int(time.time()), "expired")
    send("C1", "runs/expired/expire", dict(rv=1))
    send("C1", "runs/expired/expire", dict(rv=1), status=409)
    assert api.store["stocks"]["P2~BLK"]["F"] == 12


def test_pool():
    for actor, p, q, nv in [("V2", "P2", 12, 1), ("V3", "P3", 13, 2)]:
        send(
            actor,
            "runs/claim",
            dict(point=p, need="S2~BLK", qty=q, nv=nv, vv=1, sv=1),
            status=201,
        )
    assert api.store["needs"]["S2~BLK"]["G"] == 0
    for r in list(api.store["runs"].values()):
        path = "runs/" + r["id"] + "/"
        send(r["point"], path + "pickup", dict(rv=1, actual=r["held"]))
        send("S2", path + "deliver", dict(rv=2, actual=r["held"], need="S2~BLK"))
    assert api.store["needs"]["S2~BLK"]["Y"] == 25


def test_area():
    now = int(time.time())
    api.store = api.seed(now, "area")
    claim("V1", 20, status=201)
    central = next(
        z for z in api.zones(api.store, "BLK", now) if z["zone"] == "Central"
    )
    assert (central["held"], central["received"], central["target"]) == (20, 0, 55)
    offers = api.suggest(api.store, dict(scopeId="V3", role="VOL", enabled=True), now)
    assert [o["need"] for o in offers] == ["S1~BLK", "S3~BLK", "S2~BLK"]


def run30(q=30):
    rid = claim(status=201).json()["data"]["run"]
    path = "runs/" + rid + "/"
    send("P1", path + "pickup", dict(rv=1, actual=q))
    return path


def edit(total, version, site="S1", **kwargs):
    return send(
        site,
        "needs/" + site + "~BLK",
        dict(nv=version, total=total, reason="UPDATED_COUNT"),
        **kwargs,
    )


def test_claim_demand_actor_and_capacity():
    edit(20, 1)
    api.store["volunteers"]["V2"]["slots"] = 15
    api.store["stocks"]["P2~BLK"].update(I=15, F=15)
    for actor, p, status in [("V2", "P2", 201), ("V3", "P3", 409), ("V2", "P2", 409)]:
        send(
            actor,
            "runs/claim",
            dict(point=p, need="S1~BLK", qty=15, sv=1, nv=2, vv=1),
            status=status,
        )
    assert api.store["needs"]["S1~BLK"]["G"] == 5
    assert len(api.store["events"]) == 2


def test_claim_overflow_and_validation():
    api.store["volunteers"]["V4"]["slots"] = 40
    claim(q=31, status=409)
    for q in [0, -1, 1.1, True, "5"]:
        claim(q=q, status=422)
    assert not api.store["events"]


@pytest.mark.parametrize("offset", [-1, 0, 1])
def test_pickup_expiry_boundary(offset):
    rid = claim(status=201).json()["data"]["run"]
    now = api.store["runs"][rid]["expiry"] + offset
    with api.lock:
        actor = dict(enabled=True, role="POINT", scopeId="P1", sub="P1")
        cmd = dict(
            method="POST",
            path=f"runs/{rid}/pickup",
            body=dict(rv=1, actual=30),
            shift=api.store["shift"],
        )
        if offset < 0:
            assert api.decide(api.store, cmd, actor, now)["result"]["c"] == 30
        else:
            with pytest.raises(api.DomainError, match="Expired"):
                api.decide(api.store, cmd, actor, now)


def test_partial_pickup_return_wrong_receiver():
    rid = claim("V1", 20, status=201).json()["data"]["run"]
    path = f"runs/{rid}/"
    send("P1", path + "pickup", dict(rv=1, actual=12))
    b = dict(rv=2, need="S1~BLK", actual=8)
    send("S2", path + "deliver", b, status=403)
    key = str(uuid4())
    send("S1", path + "deliver", b, key=key)
    send("S1", path + "deliver", b, key=key)
    send("S1", path + "deliver", b, status=403)
    send("V1", path + "return-plan", dict(rv=3, reason="SHIFT_END"))
    send("P1", path + "return", dict(rv=4, qty=4, condition="GOOD"))
    st = api.store["stocks"]["P1~BLK"]
    assert (st["F"], st["D"], st["C"]) == (22, 8, 0)
    assert api.store["needs"]["S1~BLK"]["Y"] == 8


def test_shrink_before_pickup_and_cancel():
    rid = claim(status=201).json()["data"]["run"]
    edit(10, 2)
    send("P1", f"runs/{rid}/pickup", dict(rv=1, actual=30), status=409)
    for status in [200, 409]:
        send(
            "V4", f"runs/{rid}/cancel", dict(rv=2, reason="UNAVAILABLE"), status=status
        )
    assert api.store["stocks"]["P1~BLK"]["F"] == 30


def test_stale_route_and_decline():
    path = run30()
    edit(10, 3)
    edit(0, 1, "S2")
    body = dict(rv=3, routeRev=2, target="S2~BLK")
    send(
        "V4",
        path + "accept-route",
        {**body, "qty": 20, "nv": 1, "from": "S1"},
        status=409,
    )
    send("V4", path + "decline-route", dict(body, reason="SHIFT_END"))
    assert next(iter(api.store["runs"].values()))["u"] == 20


def test_partial_pickup_shrink():
    path = run30(20)
    edit(10, 3)
    send(
        "V4",
        path + "accept-route",
        dict(rv=3, routeRev=2, target="S2~BLK", qty=20, nv=1, **{"from": "S1"}),
        status=409,
    )
    r = next(iter(api.store["runs"].values()))
    assert (r["c"], r["u"]) == (20, 10)
    edit(200, 4)
    assert api.store["needs"]["S1~BLK"]["B"] == 10


def test_rollback_last_write(monkeypatch):
    from copy import deepcopy

    original = deepcopy(api.store)
    real = api.decide

    def broken(*args):
        plan = real(*args)
        plan["writes"].append(dict(entity="missing", id="bad", row={}))
        return plan

    monkeypatch.setattr(api, "decide", broken)
    with pytest.raises(KeyError):
        claim()
    assert original == api.store


def test_receipt_identity_and_shift():
    key = str(uuid4())
    for _ in range(5):
        claim(key=key, status=201)
    with TestClient(api.app) as client:

        def read(actor, shift):
            return client.get(
                "/v1/commands/" + key,
                headers={"X-Demo-Actor": actor, "X-Shift-Id": shift},
            )

        assert read("V4", api.store["shift"]).json()["data"]["committed"]
        assert read("V6", api.store["shift"]).status_code == 404
        assert read("V4", "old").status_code == 409
        assert read("admin", api.store["shift"]).status_code == 401
    assert len(api.store["events"]) == 1


def test_mixed_holds_and_cargo():
    for i, actor in enumerate(["V1", "V4", "V6", "V2"]):
        point = api.store["volunteers"][actor]["point"]
        rid = send(
            actor,
            "runs/claim",
            dict(
                point=point,
                need="S1~BLK",
                qty=5,
                nv=api.store["needs"]["S1~BLK"]["v"],
                sv=api.store["stocks"][point + "~BLK"]["v"],
                vv=1,
            ),
            status=201,
        ).json()["data"]["run"]
        if i < 2:
            send(point, "runs/" + rid + "/pickup", dict(rv=1, actual=5))
    edit(4, 7)
    assert api.store["needs"]["S1~BLK"]["B"] == 4
    assert sum(r["u"] for r in api.store["runs"].values()) == 6


def test_reconfirm_grow_replay():
    edit(30, 1)
    assert not api.store["needs"]["S1~BLK"]["totalEditCount"]
    key = str(uuid4())
    for _ in range(2):
        edit(0, 2, key=key)
    edit(20, 3)
    assert api.store["needs"]["S1~BLK"]["totalEditCount"] == 2


def test_pool_preview_availability_and_time():
    now = int(time.time())
    a = dict(role="COORD", scopeId="C1", enabled=True)
    before = api.read(api.store, "dashboard", a, dict(poolNeed="S2~BLK"), now)
    assert [x["qty"] for x in before["proposed"]] == [12, 13] and not api.store[
        "events"
    ]
    v = dict(role="VOL", scopeId="V1", enabled=True)
    api.store["slotCosts"] = {"BLK": 2}
    assert api.suggest(api.store, v, now)[0]["max"] == 10
    for reason in ["STALE", "NO_ROUTE", "WINDOW"]:
        s = api.seed(now)
        if reason == "STALE":
            s["needs"]["S1~BLK"]["confirmedAt"] -= 7201
        if reason == "NO_ROUTE":
            s["matrix"]["P1-S1"] = None
        if reason == "WINDOW":
            s["sites"]["S1"]["closes"] = now
        reasons = {}
        assert not any(
            o["need"] == "S1~BLK" for o in api.suggest(s, v, now, reasons=reasons)
        )
        assert reason in reasons


def test_stock_unavailable_and_frozen():
    now = int(time.time())
    v = dict(role="VOL", scopeId="V1", enabled=True)
    reasons = {}
    assert not api.suggest(api.store, v, now, "CAP", reasons)
    assert reasons == {"NO_STOCK": 1}
    send(
        "P1", "stock/freeze", dict(point="P1", sku="BLK", sv=1, reason="COUNT_MISMATCH")
    )
    claim(status=409)
    assert not api.suggest(api.store, v, now)
    send("P1", "stock", dict(point="P1", sku="BLK", sv=2, qty=5), status=409)
    assert api.store["stocks"]["P1~BLK"]["F"] == 30


def test_off_duty_and_capacity():
    with TestClient(api.app) as c:
        headers = {
            "X-Demo-Actor": "V4",
            "X-Shift-Id": api.store["shift"],
            "Idempotency-Key": str(uuid4()),
        }
        assert (
            c.patch(
                "/v1/volunteers/me", headers=headers, json={"available": False, "vv": 1}
            ).status_code
            == 200
        )
        assert c.get("/v1/volunteers/assignments", headers=headers).json()["data"][
            "reasons"
        ] == {"OFF_DUTY": 1}
        claim(status=409)
        api.store["volunteers"]["V4"].update(available=True, slots=0)
        assert not c.get("/v1/volunteers/assignments", headers=headers).json()["data"][
            "offers"
        ]


def test_disabled_and_limited_views():
    a = dict(role="VOL", scopeId="V1", enabled=False, sub="fake")
    with pytest.raises(api.DomainError):
        api.read(api.store, "me", a, {}, 0)
    a.update(enabled=True, scopeId="C1")
    with pytest.raises(api.DomainError):
        api.read(api.store, "dashboard", a, {}, 0)
    run30()
    r = api.read(api.store, "runs", dict(a, role="SHELTER", scopeId="S1"), {}, 0)[
        "items"
    ][0]
    assert "owner" not in r and "visited" not in r
    assert (
        api.read(api.store, "runs", dict(a, role="SHELTER", scopeId="S3"), {}, 0)[
            "items"
        ]
        == []
    )


def test_seeded_interleavings():
    from random import Random

    rng = Random(721)
    for _ in range(12):
        api.store = api.seed(int(time.time()))
        qty = rng.randint(1, 20)
        rid = claim("V1", qty, status=201).json()["data"]["run"]
        path = "runs/" + rid + "/"
        new = rng.randint(0, 30)
        jobs = [
            lambda: edit(new, 2, status=None),
            lambda: send("P1", path + "pickup", dict(rv=1, actual=qty), status=None),
        ]
        rng.shuffle(jobs)
        with ThreadPoolExecutor(2) as pool:
            codes = list(pool.map(lambda f: f().status_code, jobs))
        assert 200 in codes and set(codes) <= {200, 409}
        check_invariants(api.store)


def test_incident_and_zero_receipt():
    path = run30()
    send("S1", path + "deliver", dict(rv=2, need="S1~BLK", actual=0), status=422)
    send("V4", path + "incident", dict(rv=2, reason="BREAKDOWN"))
    send("S1", path + "deliver", dict(rv=3, need="S1~BLK", actual=30), status=409)
    assert api.store["stocks"]["P1~BLK"]["C"] == 30
    assert api.store["volunteers"]["V4"]["run"]


def test_damaged_return_and_no_stock_intake():
    path = run30()
    send("V4", path + "return-plan", dict(rv=2, reason="SHIFT_END"))
    send("P1", path + "return", dict(rv=3, qty=30, condition="DAMAGED"))
    assert api.store["stocks"]["P1~BLK"]["Q"] == 30
    send("P1", "stock", dict(point="P1", sku="CAP", qty=7, sv=1))
    send("S1", "needs", dict(site="S1", sku="CAP", total=9, E=1, V=0.5), status=201)
    assert (
        api.suggest(
            api.store,
            dict(role="VOL", scopeId="V1", enabled=True),
            int(time.time()),
            "CAP",
        )[0]["max"]
        == 7
    )


def test_stale_demo_refresh_only_when_empty():
    with TestClient(api.app) as c:
        headers = {"X-Demo-Actor": "C1"}
        api.store = api.seed(int(time.time()) - 18000)
        old = api.store["shift"]
        assert c.get("/v1/me", headers=headers).json()["data"]["shift"] != old
        assert (
            c.get("/v1/dashboard", headers={**headers, "X-Shift-Id": old}).status_code
            == 409
        )
        api.store = api.seed(int(time.time()) - 18000, "expired")
        before = api.store["shift"]
        assert c.get("/v1/me", headers=headers).json()["data"]["shift"] == before
        assert api.store["stocks"]["P2~BLK"]["R"] == 8


def test_return_breakdown_cannot_erase_custody():
    path = run30()
    send("V4", path + "cancel", dict(rv=2, reason="UNAVAILABLE"), status=409)
    send("V4", path + "return-plan", dict(rv=2, reason="RECEIVER_CLOSED"))
    assert api.store["needs"]["S1~BLK"]["G"] == 30
    send("V4", path + "incident", dict(rv=3, reason="BREAKDOWN"))
    send("P1", path + "return", dict(rv=4, qty=30, condition="GOOD"), status=409)
    assert api.store["stocks"]["P1~BLK"]["C"] == 30
    run = api.store["runs"][api.store["volunteers"]["V4"]["run"]]
    assert (run["previousState"], run["state"], run["reason"]) == (
        "RETURNING",
        "INCIDENT",
        "BREAKDOWN",
    )


def test_claim_against_shortage():
    with ThreadPoolExecutor(2) as pool:
        a = pool.submit(claim, status=None)
        b = pool.submit(
            send,
            "P1",
            "stock/freeze",
            dict(sku="BLK", point="P1", sv=1, counted=0, reason="COUNT_MISMATCH"),
            status=None,
        )
    assert (a.result().status_code, b.result().status_code) in {(201, 409), (409, 200)}
    assert len(api.store["events"]) == 1


def test_map_route_and_delivery():
    for role in ["P1", "V1", "S1"]:
        send(
            role,
            "shelters",
            dict(name="Centre", zone="Delhi", lat=28.62, lng=77.2),
            status=403,
        )
    for lat, lng in [(0, 0), (91, 1), (12, 181), ("28", 77)]:
        send(
            "C1",
            "mapped-points",
            dict(name="Centre", zone="Delhi", lat=lat, lng=lng),
            status=422,
        )
    site = dict(name="केंद्र", zone="दिल्ली", lat=28.61, lng=77.21)
    key = str(uuid4())
    for _ in range(2):
        send("C1", "mapped-points", site, key=key, status=201)
    send("C1", "mapped-points", dict(site, name="Duplicate"), status=409)
    assert len(api.store["events"]) == 1
    for n, lat in enumerate([28.62, 28.64, 19.07], 6):
        send("C1", "shelters", dict(site, name="Gate " + str(n), lat=lat), status=201)
        send(f"S{n}", "needs", dict(site=f"S{n}", sku="BLK", total=10, E=1), status=201)
    send("P6", "stock", dict(point="P6", sku="BLK", qty=20, sv=1))
    v = dict(role="VOL", scopeId="V1", enabled=True)
    now = int(time.time())
    assert all(
        o["need"].startswith(("S1~", "S2~", "S3~"))
        for o in api.suggest(api.store, v, now)
    )
    with TestClient(api.app) as client:
        response = client.patch(
            "/v1/volunteers/me",
            json=dict(point="P6", available=True, vv=1),
            headers={
                "X-Shift-Id": api.store["shift"],
                "Idempotency-Key": str(uuid4()),
                "X-Demo-Actor": "V1",
            },
        )
        assert response.status_code == 200
    offers = api.suggest(api.store, v, int(time.time()))
    assert [o["need"] for o in offers] == ["S6~BLK", "S7~BLK"]
    assert (
        offers[0]["timeSource"] == "PIN_ESTIMATE"
        and offers[0]["minutes"] < offers[1]["minutes"]
    )
    result = send(
        "V1",
        "runs/claim",
        dict(point="P6", need="S6~BLK", qty=10, nv=1, vv=2, sv=2),
        status=201,
    ).json()["data"]
    path = "runs/" + result["run"] + "/"
    send("P6", path + "pickup", dict(rv=1, actual=10))
    send("S6", path + "deliver", dict(rv=2, need="S6~BLK", actual=6))
    detour = api.replan(api.store, v, result["run"], "S6", int(time.time()))
    assert [o["target"] for o in detour] == ["S7~BLK"]
    send(
        "V1",
        path + "accept-route",
        {**{k: v for k, v in detour[0].items() if k != "extraMin"}, "from": "S6"},
    )
    send("S7", path + "deliver", dict(rv=4, need="S7~BLK", actual=4))
    assert api.store["stocks"]["P6~BLK"]["D"] == 10


@pytest.mark.parametrize("count", [0, 26, 30, 35])
def test_reconciliation(count):
    base = dict(point="P1", sku="BLK")
    send("P1", "stock/freeze", dict(base, sv=1, reason="COUNT_MISMATCH", counted=0))
    payload = dict(base, sv=2, counted=count)
    send("P2", "stock/recount", payload, status=403)
    send("C1", "stock/recount", payload, status=403)
    send("P1", "stock/recount", payload)
    approve = dict(payload, sv=3, reason="VERIFIED_RECOUNT")
    send("P1", "stock/reconcile", approve, status=403)
    send("C1", "stock/reconcile", dict(approve, counted=count + 1), status=409)
    key = str(uuid4())
    for _ in range(2):
        send("C1", "stock/reconcile", approve, key=key)
    st = api.store["stocks"]["P1~BLK"]
    assert st["F"] == count and not st["frozen"] and "recount" not in st
    assert st["J"] - st["L"] == count - 30
    assert len(api.store["events"]) == 3
    send("C1", "stock/reconcile", dict(approve, sv=4), status=409)


def test_recount_protects_reservations():
    rid = claim(q=20, status=201).json()["data"]["run"]
    base = dict(point="P1", sku="BLK", counted=10)
    send("P1", "stock/freeze", dict(base, sv=2, reason="COUNT_MISMATCH"))
    send("P1", "stock/recount", dict(base, sv=3))
    approve = dict(base, reason="VERIFIED_RECOUNT")
    send("C1", "stock/reconcile", dict(approve, sv=4), status=409)
    send("C1", "runs/" + rid + "/cancel", dict(rv=1, reason="COUNT_MISMATCH"))
    for sv in (4, 5):
        send("C1", "stock/reconcile", dict(approve, sv=sv), status=409)
    send("P1", "stock/recount", dict(base, sv=5))
    send("C1", "stock/reconcile", dict(approve, sv=6))
    assert api.store["stocks"]["P1~BLK"]["F"] == 10


def test_delayed_retry_same_receipt(monkeypatch):
    from types import SimpleNamespace

    now = int(time.time())
    key = str(uuid4())
    first = claim(key=key, status=201).json()["data"]
    for elapsed in [1, 2, 3, 4, 601]:
        monkeypatch.setattr(api, "time", SimpleNamespace(time=lambda: now + elapsed))
        assert claim(key=key, status=201).json()["data"] == first
    claim(q=10, key=key, status=409)
    assert len(api.store["events"]) == len(api.store["receipts"]) == 1


def test_expiry_restores_coverage_with_unknown_zone(monkeypatch):
    from types import SimpleNamespace

    actor = dict(role="COORD", scopeId="C1", enabled=True)
    rid = claim("V1", 20, status=201).json()["data"]["run"]
    api.store["sites"]["P2"]["zone"] = "Unreported"

    def dashboard():
        return {
            z["zone"]: z
            for z in api.read(api.store, "dashboard", actor, {}, int(api.time.time()))[
                "zones"
            ]
        }

    before = dashboard()
    assert before["Central"]["held"] == 20 and before["Central"]["received"] == 0
    monkeypatch.setattr(
        api, "time", SimpleNamespace(time=lambda: api.store["runs"][rid]["expiry"])
    )
    send("C1", f"runs/{rid}/expire", dict(rv=1))
    after = dashboard()
    assert after["Central"]["held"] == after["Central"]["received"] == 0
    assert (
        before["Unreported"]["reportedNeeds"]
        == after["Unreported"]["reportedNeeds"]
        == 0
    )


def test_withdraw_after_pool_preview():
    actor = dict(role="COORD", scopeId="C1", enabled=True)

    def preview():
        return api.read(
            api.store, "dashboard", actor, dict(poolNeed="S2~BLK"), int(time.time())
        )

    assert [p["volunteer"] for p in preview()["proposed"]] == ["V2", "V3"]
    assert not api.store["events"]
    with TestClient(api.app) as c:
        response = c.patch(
            "/v1/volunteers/me",
            json=dict(available=False, vv=1),
            headers={
                "X-Shift-Id": api.store["shift"],
                "X-Demo-Actor": "V3",
                "Idempotency-Key": str(uuid4()),
            },
        )
        assert response.status_code == 200
    assert all(p["volunteer"] != "V3" for p in preview()["proposed"])
    send(
        "V2",
        "runs/claim",
        dict(need="S2~BLK", point="P2", qty=12, sv=1, nv=1, vv=1),
        status=201,
    )
    assert api.store["needs"]["S2~BLK"]["G"] == 13 and len(api.store["runs"]) == 1
