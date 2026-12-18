from fastapi.testclient import TestClient
from uuid import uuid4
from backend.local import mock_api as api
from backend.local import accounts
import pytest


@pytest.fixture
def client(tmp_path, monkeypatch):
    monkeypatch.setattr(accounts, "root", tmp_path)
    with TestClient(api.app, headers={"origin": "http://127.0.0.1:5173"}) as c:
        yield c


def test_authentication(client):
    c = client
    credentials = dict(username="example", password=str(uuid4()))
    assert c.get("/v1/me").status_code == 401
    assert (
        c.post(
            "/v1/auth/signup",
            json=credentials,
            headers={"origin": "https://example.invalid"},
        ).status_code
        == 403
    )
    assert (
        c.post("/v1/auth/signup", json=dict(credentials, password="short")).status_code
        == 422
    )
    response = c.post("/v1/auth/signup", json=credentials)
    assert response.status_code == 201 and "HttpOnly" in response.headers["set-cookie"]
    assert c.post("/v1/auth/signup", json=credentials).status_code == 409
    private = c.get("/v1/me").json()["data"]
    assert private["shift"] != api.store["shift"]
    assert (
        c.get("/v1/me", headers={"X-Demo-Actor": "C1"}).json()["data"]["shift"]
        == api.store["shift"]
    )
    assert c.post("/v1/auth/logout", json={}).status_code == 200
    assert c.get("/v1/me").status_code == 401
    assert (
        c.post(
            "/v1/auth/login", json=dict(credentials, password=str(uuid4()))
        ).status_code
        == 401
    )
    assert c.post("/v1/auth/login", json=credentials).status_code == 200
    assert c.get("/v1/me").json()["data"] == private
    accounts.sessions[accounts.digest(c.cookies.get("br_session"))]["expires"] = 0
    assert c.get("/v1/me").status_code == 401


def test_invite(client):
    c = client

    def signup(name, **fields):
        return c.post(
            "/v1/auth/signup", json=dict(username=name, password=str(uuid4()), **fields)
        )

    signup("lead", kind="coordinator")
    shift = c.get("/v1/me").json()["data"]["shift"]
    assert c.post("/v1/auth/invite", json=dict(alias="C1")).status_code == 422
    code = c.post("/v1/auth/invite", json=dict(alias="V2")).json()["data"]["invite"]
    assert signup("driver", invite=code).status_code == 201
    assert signup("driver2", invite=code).status_code == 422
    assert c.get("/v1/me").json()["data"]["role"] == "VOL"
    assert c.post("/v1/auth/invite", json=dict(alias="P1")).status_code == 403
    assert c.get("/v1/dashboard", headers={"X-Shift-Id": shift}).status_code == 403
    assert (
        c.get(
            "/v1/dashboard", headers={"X-Demo-Actor": "C1", "X-Shift-Id": shift}
        ).status_code
        == 409
    )


def write(c, path, body, status=200, key=None):
    shift = c.get("/v1/me").json()["data"]["shift"]
    response = c.request(
        "PATCH" if path == "volunteers/me" else "POST",
        "/v1/" + path,
        json=body,
        headers={"X-Shift-Id": shift, "Idempotency-Key": key or str(uuid4())},
    )
    assert response.status_code == status, response.text
    return response.json().get("data")


def read_shift(c, path):
    shift = c.get("/v1/me").json()["data"]["shift"]
    return c.get("/v1/" + path, headers={"X-Shift-Id": shift}).json()["data"]


def register(c, user, **extra):
    credentials = dict(username=user, password=str(uuid4()))
    response = c.post("/v1/auth/signup", json=dict(credentials, **extra))
    assert response.status_code == 201, response.text
    return credentials


def test_solo_membership_and_claim_lock(client):
    c = client
    lead = register(c, "lead", kind="coordinator")
    assert not any(v["available"] for v in read_shift(c, "dashboard")["fleet"])
    code = c.post("/v1/auth/invite", json=dict(alias="V2")).json()["data"]["invite"]
    register(c, "solo")
    assert c.get("/v1/me").json()["data"]["solo"]
    write(c, "collection-points", dict(name="Extra", point="P1"), 403)
    offer = read_shift(c, "volunteers/assignments")["offers"][0]
    claim = write(
        c,
        "runs/claim",
        dict(qty=3, **{k: offer[k] for k in ("point", "need", "vv", "nv", "sv")}),
        201,
    )
    assert c.post("/v1/auth/join", json=dict(invite=code)).status_code == 409
    write(c, "volunteers/me", dict(point="P2", available=True, vv=offer["vv"]), 409)
    write(
        c,
        "runs/" + claim["run"] + "/cancel",
        dict(rv=claim["rv"], reason="UNAVAILABLE"),
    )
    old = c.cookies.get("br_session")
    assert c.post("/v1/auth/join", json=dict(invite=code)).status_code == 200
    assert accounts.digest(old) not in accounts.sessions
    assert c.get("/v1/me").json()["data"]["scope"] == "V2"
    assert c.post("/v1/auth/join", json=dict(invite=code)).status_code == 403
    assert c.post("/v1/auth/login", json=lead).status_code == 200
    assert [
        v["username"] for v in read_shift(c, "dashboard")["fleet"] if v["registered"]
    ] == ["solo"]


def test_new_point_route_and_shortage(client):
    c = client
    lead = register(c, "lead", kind="coordinator")
    assert c.post("/v1/auth/invite", json=dict(alias="P6")).status_code == 422
    body = dict(name="North Gate", point="P2")
    key = str(uuid4())
    for _ in range(2):
        assert write(c, "collection-points", body, 201, key)["id"] == "P6"
    write(c, "collection-points", dict(body, name=" north  gate "), 409)
    assert len(read_shift(c, "events")["items"]) == 1
    org = accounts.member(c.cookies.get("br_session"))["org"]
    api.private.pop(org)
    assert read_shift(c, "collection-points")["items"][-1]["name"] == "North Gate"
    codes = [
        c.post("/v1/auth/invite", json=dict(alias=a)).json()["data"]["invite"]
        for a in ("P6", "V1")
    ]
    staff = register(c, "gate", invite=codes[0])
    assert len(read_shift(c, "stock")["items"]) == 7
    write(c, "stock", dict(point="P6", sku="BLK", qty=12, sv=1))
    register(c, "driver", invite=codes[1])
    profile = c.get("/v1/me").json()["data"]["profile"]
    write(c, "volunteers/me", dict(point="P6", available=True, vv=profile["v"]))
    offer = read_shift(c, "volunteers/assignments")["offers"][0]
    assert offer["point"] == "P6"
    claim = write(
        c,
        "runs/claim",
        dict(qty=5, **{k: offer[k] for k in ("point", "need", "vv", "nv", "sv")}),
        201,
    )
    assert c.post("/v1/auth/login", json=staff).status_code == 200
    freeze = dict(point="P6", sku="BLK", sv=3, counted=0, reason="COUNT_MISMATCH")
    write(c, "stock/freeze", dict(freeze, sv=2), 409)
    write(c, "stock/freeze", dict(freeze, counted=12), 422)
    write(c, "stock/freeze", dict(freeze, point="P1"), 403)
    row = write(c, "stock/freeze", freeze)
    assert (row["expected"], row["counted"], row["R"], row["F"]) == (12, 0, 5, 7)
    write(c, "runs/" + claim["run"] + "/pickup", dict(rv=claim["rv"], actual=5), 409)
    assert c.post("/v1/auth/login", json=lead).status_code == 200
    assert read_shift(c, "dashboard")["free"] == 82
    write(
        c,
        "runs/" + claim["run"] + "/cancel",
        dict(rv=claim["rv"], reason="COUNT_MISMATCH"),
    )
    assert read_shift(c, "dashboard")["free"] == 82
    assert not read_shift(c, "dashboard")["fleet"][0]["offers"]


def test_privilege_and_invite_controls(client):
    c = client
    register(c, "lead", kind="coordinator")
    code = c.post("/v1/auth/invite", json=dict(alias="P1")).json()["data"]["invite"]
    body = dict(username="candidate", password=str(uuid4()))
    for data in [
        dict(kind="team"),
        dict(kind="volunteer", invite=code),
        dict(kind="coordinator", invite=code),
        dict(kind="POINT"),
        dict(role="COORD"),
    ]:
        assert c.post("/v1/auth/signup", json=dict(body, **data)).status_code == 422
    accounts.invites[accounts.digest(code)]["expires"] = 0
    assert c.post("/v1/auth/signup", json=dict(body, invite=code)).status_code == 422


def test_mapped_registry_survives_reload(client):
    c = client
    register(c, "owner", kind="coordinator")
    for n in range(6, 11):
        for path in ("mapped-points", "shelters"):
            write(
                c,
                path,
                dict(name=path + str(n), zone="Delhi", lat=28 + n / 100, lng=77.2),
                201,
            )
    org = accounts.member(c.cookies.get("br_session"))["org"]
    api.private.pop(org)
    assert read_shift(c, "collection-points")["items"][-1]["id"] == "P10"
    assert read_shift(c, "shelters")["items"][-1]["lat"] == 28.1
    code = c.post("/v1/auth/invite", json=dict(alias="S10")).json()["data"]["invite"]
    register(c, "shelter", kind="team", invite=code)
    write(c, "needs", dict(site="S10", sku="BLK", total=4, E=1), 201)
    assert read_shift(c, "needs")["items"][0]["G"] == 4
    register(c, "another", kind="coordinator")
    assert len(read_shift(c, "shelters")["items"]) == 5
