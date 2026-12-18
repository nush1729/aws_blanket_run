"""Regenerate deterministic OpenAPI 3.1 (JSON syntax is valid YAML) and fixture examples."""

import json
from pathlib import Path
from shared.validation import models
from backend.local.seed import seed
from backend.domain.queries import read
from backend.domain.engine import decide, check_invariants


def save(name, value):
    Path(name).write_text(json.dumps(value, indent=2, sort_keys=True) + "\n")


def obj(**fields):
    return dict(type="object", required=list(fields), properties=fields)


def arr(item):
    return dict(type="array", items=item)


def ref(name):
    return {"$ref": "#/components/schemas/" + name}


def response(schema, desc="Success"):
    return dict(description=desc, content={"application/json": dict(schema=schema)})


def envelope(data):
    return obj(requestId=S, serverTime=I, data=data)


def param(name, where="query", schema=None):
    return {
        "name": name,
        "in": where,
        "required": where != "query",
        "schema": schema or S,
    }


S, I, B, N, O = [
    dict(type=t) for t in ["string", "integer", "boolean", "number", "object"]
]
uuid = dict(type="string", format="uuid")
schemas = dict(
    Error=obj(requestId=S, serverTime=I, error=obj(code=S, message=S, retryable=B)),
    Stock=obj(
        id=S, point=S, sku=S, v=I, I=I, J=I, L=I, F=I, R=I, C=I, D=I, Q=I, frozen=B
    ),
    NeedRow=obj(
        id=S,
        site=S,
        sku=S,
        v=I,
        T=I,
        Y=I,
        H=I,
        B=I,
        G=I,
        U=N,
        stale=B,
        E=N,
        V=N,
        zone=S,
        opened=I,
        confirmedAt=I,
        totalEditCount=I,
        previousTotal=dict(type=["integer", "null"]),
    ),
    RunView=obj(
        id=S,
        state=S,
        point=S,
        sku=S,
        v=I,
        legs=dict(type="object", additionalProperties=I),
    ),
    Offer=obj(
        point=S,
        need=S,
        max=I,
        nv=I,
        sv=I,
        vv=I,
        U=N,
        minutes=I,
        steps=arr(O),
        plannedSlots=I,
        approvedSlots=I,
        finishAt=I,
        timeSource=S,
        reasons=arr(S),
        zone=S,
    ),
    Detour=obj(target=S, qty=I, nv=I, rv=I, routeRev=I, extraMin=I),
    Zone=obj(
        zone=S,
        target=I,
        received=I,
        held=I,
        onboardAssigned=I,
        open=I,
        reportedNeeds=I,
        activeRuns=I,
        staleCount=I,
    ),
)
schemas["Error"]["properties"]["offers"] = arr(ref("Offer"))
schemas["Stock"]["properties"].update(
    counted=I, expected=I, recount=I, recountVersion=I
)
schemas["RunView"]["properties"].update(
    reason=S,
    owner=S,
    anchor=S,
    u=I,
    c=I,
    held=I,
    received=I,
    returned=I,
    expiry=I,
    returnDue=I,
    visited=arr(S),
    routeRev=I,
)
reads = {
    "me": (
        "A",
        "",
        obj(
            role=dict(enum=["COORD", "POINT", "SHELTER", "VOL"]),
            scope=S,
            shift=S,
            subject=S,
        ),
    ),
    "dashboard": (
        "C",
        "sku poolNeed",
        dict(
            anyOf=[
                obj(
                    sku=S,
                    free=I,
                    reserved=I,
                    carried=I,
                    received=I,
                    unassigned=I,
                    incidents=I,
                    zones=arr(ref("Zone")),
                    fleet=arr(
                        obj(
                            id=S,
                            vehicle=S,
                            point=S,
                            available=B,
                            slots=I,
                            end=I,
                            v=I,
                            offers=arr(ref("Offer")),
                        )
                    ),
                    pools=O,
                    sites=arr(O),
                ),
                obj(proposed=arr(O), remaining=I, reservedByPreview=I),
            ]
        ),
    ),
    "stock": ("CP", "point sku", obj(items=arr(ref("Stock")))),
    "needs": ("CS", "site sku", obj(items=arr(ref("NeedRow")))),
    "volunteers/assignments": ("V", "sku", obj(offers=arr(ref("Offer")))),
    "runs": ("A", "state sku", obj(items=arr(ref("RunView")))),
    "runs/{id}": ("A", "", ref("RunView")),
    "runs/{id}/replan": ("V", "from", obj(offers=arr(ref("Detour")))),
    "events": ("C", "limit sku", obj(items=arr(obj(type=S, at=I, actor=S, body=O)))),
    "commands/{key}": ("A", "", obj(committed=B, status=I, result=O)),
}
fleet = reads["dashboard"][2]["anyOf"][0]["properties"]["fleet"]["items"]
fleet["properties"].update(
    registered=B,
    username=dict(type=["string", "null"]),
    run=dict(type=["string", "null"]),
)
reads["me"][2]["properties"].update(profile=dict(type=["object", "null"]))
for path in ("collection-points", "shelters"):
    reads[path] = ("A", "zone", obj(items=arr(obj(id=S, name=S, zone=S))))
    reads[path][2]["properties"]["items"]["items"]["properties"].update(lat=N, lng=N)
schemas["Offer"]["properties"].update(distanceKm=N)
paths = {}
for path, write in [(key, False) for key in reads] + [(key, True) for key in models]:
    args = [] if path == "me" else [param("X-Shift-Id", "header")]
    if "{" in path:
        args.append(
            param("key", "path", uuid) if "{key}" in path else param("id", "path")
        )
    if write:
        m = models[path]
        schemas[m.__name__] = m.model_json_schema()
        method = "patch" if path in ("needs/{id}", "volunteers/me") else "post"
        args.append(param("Idempotency-Key", "header", uuid))
        roles = {
            "mapped-points": "C",
            "shelters": "C",
            "recount": "P",
            "reconcile": "C",
            "collection-points": "C",
            "stock": "P",
            "freeze": "PC",
            "needs": "S",
            "{id}": "S",
            "expire": "C",
            "incident": "A",
            "cancel": "VC",
            "pickup": "P",
            "return": "P",
            "deliver": "S",
        }.get(path.split("/")[-1], "V")
        shape = {
            "mapped-points": obj(id=S, name=S, zone=S, lat=N, lng=N, v=I),
            "shelters": obj(id=S, name=S, zone=S, lat=N, lng=N, v=I),
            "stock/recount": ref("Stock"),
            "stock/reconcile": ref("Stock"),
            "collection-points": obj(id=S, name=S, hub=S, zone=S, v=I),
            "volunteers/me": obj(available=B, v=I, point=S),
            "stock": ref("Stock"),
            "stock/freeze": ref("Stock"),
            "needs": obj(id=S, G=I, v=I),
            "needs/{id}": obj(T=I, detached=I, v=I),
        }.get(path, obj(run=S, state=S, rv=I))
    else:
        roles, queries, shape = reads[path]
        method = "get"
        for q in queries.split():
            args.append(
                dict(param(q, schema=I if q == "limit" else S), required=q == "from")
            )
    status = (
        "201"
        if path
        in ["needs", "runs/claim", "collection-points", "mapped-points", "shelters"]
        and write
        else "200"
    )
    op = dict(
        parameters=args,
        summary=method.upper() + " " + path,
        description="Scoped roles " + roles,
        responses={
            status: response(envelope(shape)),
            "default": response(ref("Error"), "Rejected or unresolved"),
        },
    )
    if write:
        op["requestBody"] = dict(
            required=True, content={"application/json": dict(schema=ref(m.__name__))}
        )
    if path == "stock" and write:
        op["responses"]["201"] = op["responses"]["200"]
    paths.setdefault("/" + path, {})[method] = op
spec = dict(
    openapi="3.1.0",
    info=dict(
        title="Blanket Run",
        version="1.2.0",
        description="A any scoped user, C coordinator, S shelter, P collection point, V volunteer. Epoch seconds. Integer quantities. JSON only, at most 8192 bytes.",
    ),
    servers=[dict(url="/v1")],
    security=[dict(accessToken=[])],
    components=dict(
        schemas=schemas,
        securitySchemes=dict(accessToken=dict(type="http", scheme="bearer")),
    ),
    paths=paths,
)
save("shared/openapi.yaml", spec)
now = 1797517800
examples = []
for case in ["standard", "area", "expired"]:
    s = seed(now, case)
    s["shift"] = "T1"
    check_invariants(s)
    assert sum(x["F"] + x["R"] for x in s["stocks"].values() if x["sku"] == "BLK") == 82
    assert sum(x["T"] for x in s["needs"].values() if x["sku"] == "BLK") == 98
    save("fixtures/" + case + ".json", s)
s = seed(now)
s["shift"] = "T1"
actor = dict(scopeId="V1", role="VOL", enabled=True, sub="V1")
for path in [
    "me",
    "volunteers/assignments",
    "dashboard",
    "stock",
    "needs",
    "runs",
    "events",
    "collection-points",
    "shelters",
]:
    a = (
        actor
        if path in ("me", "volunteers/assignments")
        else dict(actor, role="COORD", scopeId="C1")
    )
    examples.append(
        dict(
            path="/" + path,
            method="get",
            status="200",
            response=dict(
                requestId="example", serverTime=now, data=read(s, path, a, {}, now)
            ),
        )
    )
cmd = dict(
    path="runs/claim",
    method="POST",
    shift="T1",
    runId="r1",
    key="653a46b8-2425-44e6-9c25-270ec1438921",
    body=dict(point="P1", need="S1~BLK", qty=20, nv=1, vv=1, sv=1),
)
plan = decide(s, cmd, actor, now)
save("shared/claim-plan.json", dict(actor=actor, command=cmd, now=now, plan=plan))
examples.append(
    dict(
        path="/runs/claim",
        method="post",
        body=cmd["body"],
        status="201",
        response=dict(requestId="example", serverTime=now, data=plan["result"]),
    )
)
examples.append(
    dict(
        path="/runs/claim",
        method="post",
        body=cmd["body"],
        status="409",
        response=dict(
            requestId="example",
            serverTime=now,
            error=dict(
                code="STOCK_CHANGED", message="Review new quantity", retryable=False
            ),
        ),
    )
)
save("shared/examples.json", examples)
save(
    "fixtures/manifest.json",
    dict(
        epoch=now,
        shift="T1",
        scenarios={
            "race": "standard",
            "reroute": "standard",
            "no-show": "expired",
            "pool": "standard",
            "area": "area",
        },
        blankets=82,
        demand=98,
        actors=dict(
            COORD=["C1"],
            POINT=["P" + str(i) for i in range(1, 6)],
            SHELTER=["S" + str(i) for i in range(1, 6)],
            VOL=list(s["volunteers"]),
        ),
    ),
)
