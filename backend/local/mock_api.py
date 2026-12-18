import json, os, re, time
from uuid import uuid4, UUID
from copy import deepcopy
from threading import Lock
from shared.validation import models
from fastapi import FastAPI, Request, Depends
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from starlette.middleware.trustedhost import TrustedHostMiddleware
from pydantic import ValidationError
from backend.domain.engine import (
    DomainError,
    decide,
    require,
    suggest,
    replan,
    zones,
    score,
    pool,
)
from backend.domain.queries import read
from backend.local.seed import seed
from backend.local import accounts
from starlette.concurrency import run_in_threadpool

app = FastAPI(title="Blanket Run local", version="1")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://127.0.0.1:5173", "http://127.0.0.1:4173"],
    allow_credentials=True,
    allow_methods=["GET", "POST", "PATCH"],
    allow_headers=["X-Demo-Actor", "X-Shift-Id", "Idempotency-Key", "Content-Type"],
)
app.add_middleware(TrustedHostMiddleware, allowed_hosts=["127.0.0.1", "testserver"])
lock = Lock()
store = seed(int(time.time()), os.getenv("BLANKET_CASE"))


def reply(data, status=200, error=False):
    return JSONResponse(
        dict(
            requestId=str(uuid4()),
            serverTime=int(time.time()),
            **(data if error else dict(data=data))
        ),
        status,
        headers={"Cache-Control": "no-store"},
    )


@app.exception_handler(DomainError)
async def failure(req, exc):
    return reply(
        dict(
            error=dict(code=exc.code, message=exc.message, retryable=False),
            **exc.details
        ),
        exc.status,
        True,
    )


private = {}
origins = {"http://127.0.0.1:5173", "http://127.0.0.1:4173"}


@app.post("/v1/auth/{action}")
async def authenticate(action: str, req: Request):
    require(req.headers.get("origin") in origins, "ORIGIN", 403)
    require(
        req.headers.get("content-type", "").split(";")[0] == "application/json",
        "JSON_REQUIRED",
        400,
    )
    raw = await req.body()
    require(len(raw) <= 4096, "TOO_LARGE", 400)
    try:
        body = json.loads(raw)
    except (ValueError, UnicodeError):
        raise DomainError(400, "MALFORMED")
    require(type(body) == dict, "INVALID_FIELDS", 422)
    token_in = req.cookies.get("br_session", "")

    def authenticate_local():
        if action == "join":
            with lock:
                m = accounts.member(token_in)
                require(m["alias"] == "V1", "FORBIDDEN", 403)
                require(not current(m)["volunteers"]["V1"]["run"], "FINISH_RUN_FIRST")
                return accounts.handle(action, body, token_in)
        return accounts.handle(action, body, token_in)

    result, token = await run_in_threadpool(authenticate_local)
    response = reply(result, 201 if action == "signup" else 200)
    if token:
        response.set_cookie(
            "br_session",
            token,
            httponly=True,
            samesite="strict",
            max_age=28800,
            path="/v1",
        )
    elif action == "logout":
        response.delete_cookie("br_session", path="/v1")
    return response


def actor(req: Request):
    a = req.headers.get("X-Demo-Actor", "")
    m = None
    if not a:
        if req.method != "GET":
            require(req.headers.get("origin") in origins, "ORIGIN", 403)
        m = accounts.member(req.cookies.get("br_session", ""))
        a = m["alias"]
    require(
        re.fullmatch("C1|[PS][1-9][0-9]{0,2}|V[1-6]", a)
        and (m or not a.startswith(("P", "S")) or a in store["sites"]),
        "SIGN_IN",
        401,
    )
    return dict(
        role=dict(C="COORD", S="SHELTER", P="POINT", V="VOL")[a[0]],
        scopeId=a,
        sub=m["subject"] if m else a,
        org=m["org"] if m else None,
        enabled=True,
    )


def current(a):
    org = a.get("org")
    if not org:
        return store
    if org not in private:
        now = int(time.time())
        state = seed(now)
        for pid, name, hub, zone, lat, lng in accounts.points(org):
            plan = decide(
                state,
                dict(
                    path=(
                        "collection-points"
                        if hub
                        else "shelters" if pid.startswith("S") else "mapped-points"
                    ),
                    method="POST",
                    shift=state["shift"],
                    body=(
                        dict(name=name, point=hub)
                        if hub
                        else dict(name=name, zone=zone, lat=lat, lng=lng)
                    ),
                ),
                dict(role="COORD", scopeId="C1", enabled=True),
                now,
            )
            require(plan["result"]["id"] == pid, "INVALID_REGISTRY")
            for w in plan["writes"]:
                state[w["entity"]][w["id"]] = w["row"]
        private[org] = state
    state = private[org]
    members = accounts.roster(org)
    for key, v in state["volunteers"].items():
        if key not in members:
            v.update(available=False, registered=False)
        elif not v.get("registered"):
            v.update(available=True, registered=True, v=v["v"] + 1)
    return state


def shift(req, store):
    require(req.headers.get("X-Shift-Id") == store["shift"], "SHIFT_CHANGED")


@app.get("/v1/{path:path}")
def get(path: str, req: Request, a=Depends(actor)):
    global store
    with lock:
        state = current(a)
        now = int(time.time())
        if path != "me":
            shift(req, state)
        elif not any(state[k] for k in ("events", "receipts", "runs")) and now >= max(
            site["closes"] for k, site in state["sites"].items() if k.startswith("P")
        ):
            # Bootstrap only. Never age out recorded work or reuse an epoch.
            state = seed(
                now, os.getenv("BLANKET_CASE") if not a.get("org") else "standard"
            )
            if a.get("org"):
                private.pop(a["org"])
                state = current(a)
            else:
                store = state
        data = read(state, path, a, req.query_params, now)
        if a.get("org"):
            if path == "dashboard":
                members = accounts.roster(a["org"])
                for driver in data["fleet"]:
                    driver["username"] = members.get(driver["id"])
            elif path == "me" and a["role"] == "VOL":
                data["solo"] = "C1" not in accounts.roster(a["org"])
        return reply(data)


def commit(a, path, method, key, b):
    global store
    snapshot = current(a)
    token = (a["sub"], key)
    digest = (method, path, b)
    if token in snapshot["receipts"]:
        original, status, result = snapshot["receipts"][token]
        require(original == digest, "KEY_REUSE")
        return reply(result, status)
    now = int(time.time())
    cmd = dict(
        path=path,
        method=method,
        body=b,
        shift=snapshot["shift"],
        key=key,
        runId="R" + key.replace("-", ""),
    )
    try:
        plan = decide(snapshot, cmd, a, now)
    except DomainError as e:
        if path == "runs/claim" and e.status == 409:
            e.details["offers"] = suggest(snapshot, a, now, b["need"].split("~")[1])
        raise
    new = deepcopy(snapshot)
    plan["event"]["sku"] = (
        "ALL"
        if path in ("collection-points", "mapped-points", "shelters", "volunteers/me")
        else b.get("sku") or plan["result"].get("sku") or path.split("~")[-1]
    )
    for w in plan["writes"]:
        new[w["entity"]][w["id"]] = w["row"]
    new["events"].insert(0, dict(plan["event"], id=key, path=path))
    new["receipts"][token] = (digest, plan["status"], plan["result"])
    response = reply(plan["result"], plan["status"])
    if a.get("org"):
        if path in ("collection-points", "mapped-points", "shelters"):
            accounts.register(a["org"], plan["result"])
        private[a["org"]] = new
    else:
        store = new
    return response


@app.api_route("/v1/{path:path}", methods=["POST", "PATCH"])
async def post(path: str, req: Request, a=Depends(actor)):
    require(
        req.headers.get("content-type", "").split(";")[0] == "application/json",
        "JSON_REQUIRED",
        400,
    )
    raw = await req.body()
    require(len(raw) <= 8192, "TOO_LARGE", 400)
    model = next(
        (
            m
            for k, m in models.items()
            if re.fullmatch(k.replace("{id}", "[A-Za-z0-9~-]+"), path)
        ),
        None,
    )
    require(model, "NOT_FOUND", 404)
    require(
        req.method
        == (
            "PATCH" if path.startswith("needs/") or path == "volunteers/me" else "POST"
        ),
        "METHOD",
        400,
    )
    if path.startswith("needs/"):
        require(
            re.fullmatch(
                "needs/S[1-9][0-9]{0,2}~(BLK|AD-M|AD-L|CH-8Y|CAP|SOCK-M|SOCK-L)", path
            ),
            "INVALID_ID",
            400,
        )
    try:
        key = str(UUID(req.headers.get("idempotency-key", "")))
        try:
            payload = json.loads(raw)
        except (ValueError, UnicodeError):
            raise DomainError(400, "MALFORMED")
        b = model.model_validate(payload).model_dump(by_alias=True, exclude_none=True)
    except ValidationError:
        raise DomainError(422, "INVALID_FIELDS")
    except ValueError:
        raise DomainError(400, "KEY_REQUIRED")
    with lock:
        if a["org"]:
            # A solo-to-team move or sign-out can revoke a session while the body is read.
            member = accounts.member(req.cookies.get("br_session", ""))
            require(
                member["org"] == a["org"] and member["subject"] == a["sub"],
                "SIGN_IN",
                401,
            )
        shift(req, current(a))
        return commit(a, path, req.method, key, b)
