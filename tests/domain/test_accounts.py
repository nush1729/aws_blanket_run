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

    signup("lead")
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
