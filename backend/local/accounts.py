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
    con.execute(
        "CREATE TABLE IF NOT EXISTS points(org TEXT, pid TEXT, name TEXT, hub TEXT, PRIMARY KEY(org,pid))"
    )
    con.execute(
        "CREATE TABLE IF NOT EXISTS mapped(org TEXT, pid TEXT, zone TEXT, lat REAL, lng REAL, PRIMARY KEY(org,pid))"
    )
    return con


def register(org, site):
    with closing(db()) as con, con:
        con.execute(
            "INSERT INTO points VALUES (?,?,?,?)",
            (org, site["id"], site["name"], site.get("hub")),
        )
        if "lat" in site:
            con.execute(
                "INSERT INTO mapped VALUES (?,?,?,?,?)",
                (org, site["id"], site["zone"], site["lat"], site["lng"]),
            )


def roster(org):
    with closing(db()) as con:
        return dict(con.execute("SELECT alias,name FROM members WHERE org=?", (org,)))


def points(org):
    with closing(db()) as con:
        return list(
            con.execute(
                "SELECT pid,name,hub,zone,lat,lng FROM points LEFT JOIN mapped USING(org,pid) WHERE org=? ORDER BY substr(pid,1,1),CAST(substr(pid,2) AS INTEGER)",
                (org,),
            )
        )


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
                isinstance(alias, str)
                and re.fullmatch("[PS][1-9][0-9]{0,2}|V[1-6]", alias),
                "INVALID_ROLE",
                422,
            )
            if alias.startswith(("P", "S")) and int(alias[1:]) > 5:
                require(
                    any(p[0] == alias for p in points(m["org"])), "UNKNOWN_POINT", 422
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
        if action == "join":
            m = lookup(current)
            require(
                m["alias"] == "V1" and "C1" not in roster(m["org"]), "FORBIDDEN", 403
            )
            code = body.get("invite")
            require(isinstance(code, str), "INVALID_FIELDS", 422)
            ticket = invites.get(digest(code.strip()))
            require(
                ticket and ticket["alias"].startswith("V"),
                "INVALID_OR_EXPIRED_INVITE",
                422,
            )
            with closing(db()) as con, con:
                con.execute(
                    "UPDATE members SET org=?,alias=? WHERE subject=?",
                    (ticket["org"], ticket["alias"], m["subject"]),
                )
            invites.pop(digest(code.strip()))
            for key in [k for k, v in sessions.items() if v["subject"] == m["subject"]]:
                sessions.pop(key)
            token = secrets.token_urlsafe(32)
            sessions[digest(token)] = dict(
                m, org=ticket["org"], alias=ticket["alias"], expires=now + 28800
            )
            return dict(scope=ticket["alias"]), token
        require(action in ("signup", "login"), "NOT_FOUND", 404)
        require(
            set(body)
            <= (
                {"username", "password", "invite", "kind"}
                if action == "signup"
                else {"username", "password"}
            )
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
                require(len(password.strip()) >= 12, "USE_AT_LEAST_12_CHARACTERS", 422)
                code = body.get("invite", "").strip()
                kind = body.get("kind", "team" if code else "volunteer")
                require(
                    kind in ("volunteer", "coordinator", "team"), "INVALID_ROLE", 422
                )
                require(kind != "team" or code, "INVITE_REQUIRED", 422)
                require(kind != "coordinator" or not code, "INVALID_FIELDS", 422)
                alias, org = ("V1" if kind == "volunteer" else "C1"), secrets.token_hex(
                    16
                )
                if code:
                    ticket = invites.get(digest(code))
                    require(ticket, "INVALID_OR_EXPIRED_INVITE", 422)
                    require(
                        kind != "volunteer" or ticket["alias"].startswith("V"),
                        "VOLUNTEER_INVITE_REQUIRED",
                        422,
                    )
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
