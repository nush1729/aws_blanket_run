from uuid import uuid4
from concurrent.futures import ThreadPoolExecutor
from copy import deepcopy
import pytest
from backend.domain.engine import DomainError
from backend.aws.store import Store, wire_transaction
from backend.aws.handler import handle


def command(path, body, key=None):
    key = key or str(uuid4())
    return dict(
        method="PATCH" if path.startswith("needs/") else "POST",
        path=path,
        body=body,
        shift="T1",
        key=key,
        runId="R" + key.replace("-", ""),
    )


def claim():
    return command(
        "runs/claim", dict(point="P1", need="S1~BLK", qty=20, sv=1, nv=1, vv=1)
    )


def test_persistent_retry_and_receipt_isolation(cloud):
    s, now, put = cloud
    c = claim()
    original = s.command("V1", c, now)
    fresh = Store(s.client, s.table, s.org)
    assert fresh.command("V1", c, now + 601) == original
    state, *_ = s.snapshot("C1")
    assert (state["stocks"]["P1~BLK"]["F"], state["stocks"]["P1~BLK"]["R"]) == (10, 20)
    assert len(state["events"]) == 1
    with pytest.raises(DomainError, match="Unknown"):
        s.read("V6", "commands/" + c["key"], "T1", {}, now)
    changed = deepcopy(c)
    changed["body"]["qty"] = 19
    with pytest.raises(DomainError):
        s.command("V1", changed, now)
    put(dict(PK="ORG#D", SK="USER#V1", v=2, enabled=False, role="VOL", scopeId="V1"))
    with pytest.raises(DomainError) as e:
        s.command("V1", c, now)
    assert e.value.status == 403


@pytest.mark.skipif(
    not __import__("os").getenv("EMBER_DYNAMODB_LOCAL"),
    reason="Moto is not thread safe. Run with DynamoDB Local.",
)
def test_claim_race(cloud):
    s, now, _ = cloud

    def run(subject):
        try:
            return s.command(subject, claim(), now)[0]
        except DomainError as e:
            return e.status

    with ThreadPoolExecutor(2) as pool:
        outcomes = list(pool.map(run, ["V1", "V6"]))
    assert outcomes.count(201) == 1
    assert all(c in (201, 409, 503) for c in outcomes)
    state, *_ = s.snapshot("C1")
    assert state["stocks"]["P1~BLK"]["R"] == 20
    assert len(state["events"]) == 1


def test_lost_response_recovers_committed_receipt(cloud, monkeypatch):
    from botocore.exceptions import ReadTimeoutError

    s, now, _ = cloud
    original = s.client.transact_write_items

    def lose(**kw):
        original(**kw)
        raise ReadTimeoutError(endpoint_url="http://127.0.0.1:8098")

    monkeypatch.setattr(s.client, "transact_write_items", lose)
    assert s.command("V1", claim(), now)[0] == 201
    assert len(s.snapshot("C1")[0]["events"]) == 1


def test_failed_last_write_rolls_back(cloud, monkeypatch):
    s, now, _ = cloud
    original = s.client.transact_write_items

    def fail(**kw):
        kw["TransactItems"][-1]["Put"]["ConditionExpression"] = "attribute_exists(#pk)"
        return original(**kw)

    monkeypatch.setattr(s.client, "transact_write_items", fail)
    with pytest.raises(DomainError):
        s.command("V1", claim(), now)
    state, *_ = s.snapshot("C1")
    assert state["stocks"]["P1~BLK"]["F"] == 30
    assert not state["events"] and not state["runs"]


def test_pickup_partial_receipt_and_return(cloud):
    s, now, _ = cloud
    _, run = s.command("V1", claim(), now)
    rid = run["id"]
    s.command("P1", command("runs/" + rid + "/pickup", dict(rv=1, actual=12)), now)
    s.command(
        "S1",
        command("runs/" + rid + "/deliver", dict(rv=2, actual=8, need="S1~BLK")),
        now,
    )
    s.command(
        "V1",
        command("runs/" + rid + "/return-plan", dict(rv=3, reason="RECEIVER_CLOSED")),
        now,
    )
    s.command(
        "P1",
        command("runs/" + rid + "/return", dict(rv=4, qty=4, condition="GOOD")),
        now,
    )
    stock = s.snapshot("C1")[0]["stocks"]["P1~BLK"]
    assert (stock["F"], stock["D"], stock["C"]) == (22, 8, 0)


def event(now, subject="V1"):
    return dict(
        rawPath="/v1/me",
        headers={},
        requestContext=dict(
            http=dict(method="GET"),
            authorizer=dict(
                jwt=dict(
                    claims=dict(
                        iss="https://issuer.example.invalid/pool",
                        client_id="test-client",
                        sub=subject,
                        token_use="access",
                        scope="blanket-run/access",
                        exp=now + 100,
                        iat=now,
                    )
                )
            ),
        ),
    )


@pytest.mark.parametrize(
    "field,value",
    [
        ("token_use", "id"),
        ("scope", "openid"),
        ("iss", "https://wrong.invalid"),
        ("client_id", "wrong"),
        ("exp", 0),
    ],
)
def test_gateway_claims_and_disabled_membership(cloud, field, value):
    s, now, _ = cloud
    e = event(now)
    e["requestContext"]["authorizer"]["jwt"]["claims"][field] = value
    with pytest.raises(DomainError) as err:
        handle(e, s, now)
    assert err.value.status == 401


def test_api_role_and_demo_boundaries(cloud):
    s, now, _ = cloud
    e = event(now)
    assert handle(e, s, now)[1]["subject"] == "V1"
    e["rawPath"] = "/v1/dashboard"
    e["headers"]["x-shift-id"] = "T1"
    with pytest.raises(DomainError) as err:
        handle(e, s, now)
    assert err.value.status == 403
    e["headers"]["x-demo-actor"] = "C1"
    with pytest.raises(DomainError):
        handle(e, s, now)


def test_byte_limit_before_network():
    with pytest.raises(DomainError):
        wire_transaction(
            {
                "TransactItems": [
                    {"Put": {"Item": {"PK": "x", "SK": "y", "large": "a" * 300001}}}
                ]
            }
        )


def test_member_assignment_is_atomic_and_unique(cloud):
    from scripts.aws_member import assign
    from botocore.exceptions import ClientError

    s, now, _ = cloud
    assign(s, "new-volunteer", "VOL", "V3")
    assert s.membership("new-volunteer")["scopeId"] == "V3"
    with pytest.raises(ClientError):
        assign(s, "other-volunteer", "VOL", "V3")
    assert s.get("ORG#D", "USER#other-volunteer") is None
    with pytest.raises(ValueError):
        assign(s, "point-staff", "POINT", "P99")


def test_registry_and_zero_reconciliation(cloud):
    s, now, _ = cloud
    _, point = s.command(
        "C1",
        command(
            "mapped-points",
            dict(name="Hospital public gate", zone="Delhi", lat=28.61, lng=77.21),
        ),
        now,
    )
    assert point["id"] == "P6"
    assert (
        Store(s.client, s.table, s.org).snapshot("C1")[0]["sites"]["P6"]["lat"] == 28.61
    )
    s.command(
        "P1",
        command(
            "stock/freeze",
            dict(point="P1", sku="BLK", sv=1, reason="COUNT_MISMATCH", counted=0),
        ),
        now,
    )
    s.command(
        "P1",
        command("stock/recount", dict(point="P1", sku="BLK", sv=2, counted=0)),
        now,
    )
    c = command(
        "stock/reconcile",
        dict(point="P1", sku="BLK", sv=3, counted=0, reason="VERIFIED_RECOUNT"),
    )
    with pytest.raises(DomainError):
        s.command("P1", c, now)
    s.command("C1", c, now)
    stock = s.snapshot("C1")[0]["stocks"]["P1~BLK"]
    assert (stock["F"], stock["L"], stock["frozen"]) == (0, 30, False)


def test_paginated_snapshot_and_refresh(cloud, monkeypatch):
    s, now, _ = cloud
    original = s.client.query

    def pages(**kw):
        return original(**dict(kw, Limit=3))

    monkeypatch.setattr(s.client, "query", pages)
    state, *_ = s.snapshot("C1")
    assert len(state["stocks"]) == 35
    assert len(state["sites"]) == 10


def test_wrong_epoch_after_plan_rejects_every_write(cloud, monkeypatch):
    s, now, put = cloud
    original = s.client.transact_write_items

    def change(**kw):
        meta = s.get("ORG#D#SHIFT#T1", "META")
        meta["v"] += 1
        put(meta)
        return original(**kw)

    monkeypatch.setattr(s.client, "transact_write_items", change)
    with pytest.raises(DomainError):
        s.command("V1", claim(), now)
    assert s.snapshot("C1")[0]["stocks"]["P1~BLK"]["F"] == 30


def test_seed_is_atomic_and_refuses_existing_org(cloud):
    from scripts.aws_seed import initialize
    s,now,_=cloud
    other=Store(s.client,s.table,'NEW')
    shift=initialize(other,now)
    assert other.get('ORG#NEW','META')['activeShift']==shift
    before=other.query('ORG#NEW#SHIFT#'+shift)
    with pytest.raises(ValueError):initialize(other,now+1)
    assert before==other.query('ORG#NEW#SHIFT#'+shift)
