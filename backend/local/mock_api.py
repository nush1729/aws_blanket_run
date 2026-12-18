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
    result, token = await run_in_threadpool(
        accounts.handle, action, body, req.cookies.get("br_session", "")
    )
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
    require(re.fullmatch("C1|P[1-5]|S[1-5]|V[1-6]", a), "SIGN_IN", 401)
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
        private[org] = seed(int(time.time()))
    return private[org]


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
                private[a["org"]] = state
            else:
                store = state
        return reply(read(state, path, a, req.query_params, now))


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
        b.get("sku") or plan["result"].get("sku") or path.split("~")[-1]
    )
    for w in plan["writes"]:
        new[w["entity"]][w["id"]] = w["row"]
    new["events"].insert(0, dict(plan["event"], id=key, path=path))
    new["receipts"][token] = (digest, plan["status"], plan["result"])
    response = reply(plan["result"], plan["status"])
    if a.get("org"):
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
            re.fullmatch("needs/S[1-5]~(BLK|AD-M|AD-L|CH-8Y|CAP|SOCK-M|SOCK-L)", path),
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
        shift(req, current(a))
        return commit(a, path, req.method, key, b)
