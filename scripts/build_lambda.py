"""Build a Linux x86_64 Lambda artifact locally. Never uploads or deploys."""

import shutil, subprocess, sys, zipfile
from pathlib import Path

root = Path(__file__).resolve().parents[1]
target = root / "release/lambda"
if target.exists():
    shutil.rmtree(target)
target.mkdir(parents=True)
subprocess.run(
    [
        sys.executable,
        "-m",
        "pip",
        "install",
        "--platform",
        "manylinux2014_x86_64",
        "--implementation",
        "cp",
        "--python-version",
        "3.14",
        "--only-binary=:all:",
        "--target",
        str(target),
        "-r",
        str(root / "requirements-aws.txt"),
    ],
    check=True,
)
for name in ["backend/aws", "backend/domain"]:
    shutil.copytree(
        root / name, target / name, ignore=shutil.ignore_patterns("__pycache__")
    )
(target / "shared").mkdir()
shutil.copyfile(root / "shared/validation.py", target / "shared/validation.py")
with zipfile.ZipFile(root / "release/lambda.zip", "w", zipfile.ZIP_DEFLATED) as z:
    for p in target.rglob("*"):
        if p.is_file() and "__pycache__" not in p.parts:
            z.write(p, p.relative_to(target))
assert not (target / "backend/local").exists()
print("Built release/lambda.zip locally. No deployment.")
