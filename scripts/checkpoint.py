import argparse, json, subprocess, uuid
from pathlib import Path
from datetime import datetime, timezone, timedelta

parser = argparse.ArgumentParser()
parser.add_argument("--owner", choices=["app", "cloud"], required=True)
parser.add_argument("--input", type=Path, required=True)
args = parser.parse_args()
note = json.loads(args.input.read_text())


def require(condition, message):
    if not condition:
        raise SystemExit(message)


require(note.get("owner") == args.owner, "Wrong log owner")
for (
    field
) in "stage status startedIST done decisions commands tests issues remaining handoff".split():
    require(field in note, "Missing " + field)
require(note["status"] in {"DONE", "PARTIAL", "BLOCKED", "FAILED"}, "Invalid status")
if note["status"] == "DONE":
    require(
        note["tests"] and all(t.get("outcome") == "PASS" for t in note["tests"]),
        "Missing test evidence",
    )
    require(
        note.get("artifacts") and all(Path(p).is_file() for p in note["artifacts"]),
        "Missing artifact",
    )
    require(note.get("evidence") and not note["remaining"], "Unfinished stage")
uid = str(uuid.uuid5(uuid.NAMESPACE_URL, json.dumps(note, sort_keys=True)))
app = args.owner == "app"
prefix = "FRONTEND" if app else "AWS"
roots = (
    [
        "frontend",
        "backend/domain",
        "backend/local",
        "fixtures",
        "shared",
        "tests/domain",
        "tests/frontend",
        "scripts",
    ]
    if app
    else ["backend/aws", "infrastructure", "cloud-client", "tests/aws"]
)


def git(*cmd):
    r = subprocess.run(["git", *cmd], capture_output=True, text=True)
    return r.stdout.strip() if r.returncode == 0 else "unavailable"


def write(path, data):
    tmp = path.with_name(path.name + "." + uuid.uuid4().hex + ".tmp")
    tmp.write_text(data, encoding="utf-8")
    tmp.replace(path)


folder = Path("docs")
folder.mkdir(exist_ok=True)
log = folder / (prefix + "_LOG.md")
status = folder / (prefix + "_STATUS.md")
old = log.read_text() if log.exists() else ""
marker = "<!-- " + uid + " -->"
if marker in old:
    raise SystemExit(0)
note["finishedIST"] = datetime.now(timezone(timedelta(hours=5, minutes=30))).isoformat()
note["headBeforeLog"] = git("rev-parse", "--short", "HEAD")
note["workingPaths"] = git("status", "--porcelain", "--", *roots)
entry = marker + "\n## Stage " + note["stage"] + " · " + note["status"] + "\n\n"
entry += "".join(
    "**" + k + "** " + json.dumps(v, ensure_ascii=False) + "\n\n"
    for k, v in note.items()
)
if app and note.get("domainSummary"):
    d = folder / "DOMAIN_LOG.md"
    prev = d.read_text() if d.exists() else ""
    if marker not in prev:
        write(d, prev + marker + "\n\n" + note["domainSummary"] + "\n\n")
write(status, entry)
write(log, old + entry)
print(uid)
