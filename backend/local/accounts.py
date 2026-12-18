"""Loopback training accounts. The hosted build uses the external identity provider."""

import hashlib, hmac, re, secrets, sqlite3, time, os
from pathlib import Path
from contextlib import closing
from threading import Lock
from backend.domain.engine import require, DomainError

root = Path(os.environ.get("BR_ACCOUNT_DIR", ".local-state"))
mutex = Lock()
sessions = {}
failures = {}
invites = {}


def digest(value):
    return hashlib.sha256(value.encode()).digest()


def password_hash(password, salt):
    return hashlib.scrypt(
        password.encode(), salt=salt, n=2**15, r=8, p=3, maxmem=64 * 1024 * 1024
    )


def db():
    root.mkdir(mode=0o700, parents=True, exist_ok=True)
    con = sqlite3.connect(root / "accounts.db")
    con.execute(
        "CREATE TABLE IF NOT EXISTS members(name TEXT PRIMARY KEY,salt BLOB,verifier BLOB,org TEXT,alias TEXT,subject TEXT UNIQUE,UNIQUE(org,alias))"
    )
    return con


def lookup(token):
    session = sessions.get(digest(token))
    require(session and session["expires"] > time.time(), "SIGN_IN", 401)
    return session


def member(token):
    with mutex:
        return lookup(token)


def handle(action, body, current):
    now = time.time()
    with mutex:
        for cache in (sessions, invites):
            for key in [k for k, v in cache.items() if v["expires"] <= now]:
                cache.pop(key)
        if action == "logout":
            sessions.pop(digest(current), None)
            return {}, None
        if action == "invite":
            m = lookup(current)
            require(m["alias"] == "C1", "FORBIDDEN", 403)
            alias = body.get("alias")
            require(
                isinstance(alias, str) and re.fullmatch("P[1-5]|S[1-5]|V[1-6]", alias),
                "INVALID_ROLE",
                422,
            )
            with closing(db()) as con:
                require(
                    not con.execute(
                        "SELECT 1 FROM members WHERE org=? AND alias=?",
                        (m["org"], alias),
                    ).fetchone(),
                    "ROLE_TAKEN",
                )
            for key in [
                k
                for k, v in invites.items()
                if v["org"] == m["org"] and v["alias"] == alias
            ]:
                invites.pop(key)
            code = secrets.token_urlsafe(18)
            invites[digest(code)] = dict(org=m["org"], alias=alias, expires=now + 1800)
            return dict(invite=code), None
        require(action in ("signup", "login"), "NOT_FOUND", 404)
        require(
            set(body) <= set(["username", "password", "invite"])
            and all(isinstance(v, str) for v in body.values()),
            "INVALID_FIELDS",
            422,
        )
        name = body.get("username", "").lower().strip()
        password = body.get("password", "")
        require(
            re.fullmatch("[a-z0-9][a-z0-9_.-]{2,39}", name)
            and 0 < len(password) <= 128,
            "INVALID_FIELDS",
            422,
        )
        attempts = [t for t in failures.get(name, []) if t > now - 60]
        require(len(attempts) < 6, "TRY_LATER", 429)
        failures[name] = attempts + [now]
        with closing(db()) as con:
            if action == "signup":
                require(len(password) >= 12, "USE_AT_LEAST_12_CHARACTERS", 422)
                code = body.get("invite", "").strip()
                alias, org = "C1", secrets.token_hex(16)
                if code:
                    ticket = invites.get(digest(code))
                    require(ticket, "INVALID_OR_EXPIRED_INVITE", 422)
                    org, alias = ticket["org"], ticket["alias"]
                salt = secrets.token_bytes(16)
                subject = secrets.token_hex(16)
                try:
                    with con:
                        con.execute(
                            "INSERT INTO members VALUES (?,?,?,?,?,?)",
                            (
                                name,
                                salt,
                                password_hash(password, salt),
                                org,
                                alias,
                                subject,
                            ),
                        )
                except sqlite3.IntegrityError:
                    raise DomainError(409, "ACCOUNT_OR_ROLE_TAKEN")
                if code:
                    invites.pop(digest(code))
            else:
                row = con.execute(
                    "SELECT salt,verifier,org,alias,subject FROM members WHERE name=?",
                    (name,),
                ).fetchone()
                actual = password_hash(password, row[0] if row else bytes(16))
                require(
                    row and hmac.compare_digest(actual, row[1]),
                    "INVALID_CREDENTIALS",
                    401,
                )
                _, _, org, alias, subject = row
        failures.pop(name, None)
        sessions.pop(digest(current), None)
        token = secrets.token_urlsafe(32)
        sessions[digest(token)] = dict(
            org=org, alias=alias, subject=subject, expires=now + 8 * 3600
        )
        return dict(scope=alias), token
