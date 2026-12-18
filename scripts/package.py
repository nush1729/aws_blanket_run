"""Check and package the clean hosted client. No deployments or network access."""

import argparse, json, zipfile
from pathlib import Path
from urllib.parse import urlparse

parser = argparse.ArgumentParser()
parser.add_argument("--config", type=Path)
parser.add_argument("--adapter", type=Path)
args = parser.parse_args()
root = Path("frontend/dist-aws")
assert (root / "index.html").is_file(), "Run npm --prefix frontend run build:aws"
files = {
    str(p.relative_to(root)): p.read_bytes() for p in root.rglob("*") if p.is_file()
}
if {"auth-adapter.js", "public-config.json"} & files.keys():
    parser.error("Rebuild without embedded identity files")
if bool(args.adapter) != bool(args.config):
    parser.error("Supply both --config and --adapter")
if args.config:
    config = json.loads(args.config.read_text())
    if set(config) != set(
        json.loads(Path("shared/public-config.example.json").read_text())
    ):
        parser.error("Unknown or missing fields")
    for key, value in config.items():
        if not isinstance(value, str) or not value or "replace-me" in value:
            parser.error("Missing " + key)
        if key in ["apiBaseUrl", "issuer", "authDomain", "callbackUrl", "logoutUrl"]:
            url = urlparse(value)
            if (
                url.scheme != "https"
                or not url.hostname
                or url.hostname.endswith(".invalid")
                or url.username is not None
                or url.password
                or url.params
                or url.query
                or url.fragment
            ):
                parser.error("Invalid " + key)
    if not {"openid", "blanket-run/access"}.issubset(config["scope"].split()):
        parser.error("Include openid and blanket-run/access in scope")
    if not config["apiBaseUrl"].endswith("/v1"):
        parser.error("Include /v1")
    if urlparse(config["callbackUrl"]).netloc != urlparse(config["logoutUrl"]).netloc:
        parser.error("Callback and logout must share the app origin")
    origin = "https://" + urlparse(config["callbackUrl"]).netloc
    if config["callbackUrl"] != origin + "/sign-in" or config["logoutUrl"] != origin + "/":
        parser.error("Use /sign-in for callback and / for logout")
    if not args.adapter.read_bytes().strip():
        parser.error("Empty identity adapter")
    files["public-config.json"] = args.config.read_bytes()
    files["auth-adapter.js"] = args.adapter.read_bytes()
for path, raw in files.items():
    if path.endswith((".js", ".css", ".json", ".html", ".webmanifest", ".map")):
        for banned in (
            b"X-Demo-Actor",
            b"127.0.0.1",
            b"localhost",
            b"Choose your",
            b"demo-roles",
            b"Switch role",
            b"Local simulator",
            b"sessionStorage.actor",
            b"client_secret",
            b"clientSecret",
            b"PRIVATE KEY",
        ):
            if banned in raw:
                parser.error("Disallowed setting or simulator content in " + path)
out = Path("release")
out.mkdir(exist_ok=True)
target = out / ("web-configured.zip" if args.config else "web-awaiting-adapter.zip")
with zipfile.ZipFile(target, "w", zipfile.ZIP_DEFLATED) as z:
    for path, raw in files.items():
        z.writestr(path, raw)
print(target, len(files), "files")
