"""HTTP API v2 entry point. JWT signature validation belongs to API Gateway."""

import base64
import json
import os
import re
import time
from uuid import UUID, uuid4
from pydantic import ValidationError
from botocore.exceptions import BotoCoreError, ClientError
from backend.aws.store import Store
from backend.domain.engine import DomainError, require
from shared.validation import models

_store = None


def identity(event, now):
    claims = (
        event.get("requestContext", {})
        .get("authorizer", {})
        .get("jwt", {})
        .get("claims", {})
    )
    require(
        claims.get("iss") == os.environ["ISSUER"]
        and claims.get("client_id") == os.environ["CLIENT_ID"],
        "AUTH",
        401,
    )
    require(
        claims.get("token_use") == "access"
        and "blanket-run/access" in claims.get("scope", "").split(),
        "AUTH",
        401,
    )
    try:
        valid = float(claims["exp"]) > now and float(claims["iat"]) <= now
    except (KeyError, ValueError, TypeError):
        valid = False
    require(valid and claims.get("sub"), "AUTH", 401)
    return claims["sub"]


def handle(event, store, now):
    headers = {k.lower(): v for k, v in event.get("headers", {}).items()}
    require("x-demo-actor" not in headers, "DEMO_FORBIDDEN", 403)
    subject = identity(event, now)
    rawpath = event.get("rawPath", "")
    require(rawpath.startswith("/v1/"), "NOT_FOUND", 404)
    path = rawpath[4:]
    method = event["requestContext"]["http"]["method"]
    shift = headers.get("x-shift-id")
    require(path == "me" or shift, "SHIFT_REQUIRED", 400)
    if method == "GET":
        return 200, store.read(
            subject,
            path,
            None if path == "me" else shift,
            event.get("queryStringParameters") or {},
            now,
        )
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
        method
        == (
            "PATCH" if path.startswith("needs/") or path == "volunteers/me" else "POST"
        ),
        "METHOD",
        400,
    )
    require(
        headers.get("content-type", "").split(";")[0] == "application/json",
        "JSON_REQUIRED",
        400,
    )
    try:
        raw = event.get("body") or ""
        raw = (
            base64.b64decode(raw, validate=True)
            if event.get("isBase64Encoded")
            else raw.encode()
        )
        require(len(raw) <= 8192, "TOO_LARGE", 400)
        body = json.loads(raw)
    except (ValueError, UnicodeError):
        raise DomainError(400, "MALFORMED")
    try:
        body = model.model_validate(body).model_dump(by_alias=True, exclude_none=True)
    except ValidationError:
        raise DomainError(422, "INVALID_FIELDS")
    try:
        key = str(UUID(headers.get("idempotency-key", "")))
    except (ValueError, TypeError):
        raise DomainError(400, "KEY_REQUIRED")
    return store.command(
        subject,
        dict(
            method=method,
            path=path,
            body=body,
            shift=shift,
            key=key,
            runId="R" + key.replace("-", ""),
        ),
        now,
    )


def handler(event, context):
    global _store
    now = int(time.time())
    rid = str(uuid4())
    try:
        if _store is None:
            import boto3

            _store = Store(
                boto3.client("dynamodb"), os.environ["TABLE_NAME"], os.environ["ORG_ID"]
            )
        status, data = handle(event, _store, now)
        body = dict(data=data)
    except DomainError as e:
        status = e.status
        body = dict(error=dict(code=e.code, message=e.message, retryable=status >= 500))
    except (ClientError, BotoCoreError, ValueError, KeyError, TypeError):
        status = 503
        body = dict(
            error=dict(
                code="SERVICE_UNAVAILABLE",
                message="Service unavailable. Retry the original request.",
                retryable=True,
            )
        )
    return dict(
        statusCode=status,
        headers={"Content-Type": "application/json", "Cache-Control": "no-store"},
        body=json.dumps(dict(requestId=rid, serverTime=now, **body), allow_nan=False),
    )
