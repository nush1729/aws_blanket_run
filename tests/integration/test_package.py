"""Exercise both release modes without touching real deployment inputs."""

import json
import subprocess
import sys
from pathlib import Path
from zipfile import ZipFile

import pytest

ROOT = Path(__file__).resolve().parents[2]


@pytest.fixture
def build(tmp_path):
    dist = tmp_path / "frontend/dist-aws"
    dist.mkdir(parents=True)
    (dist / "index.html").write_text("Ember")
    sample = Path("shared/public-config.example.json")
    config = json.loads((ROOT / sample).read_text())
    (tmp_path / "shared").mkdir()
    (tmp_path / sample).write_text(json.dumps(config))
    config = {
        k: v.replace(".invalid", ".org").replace("replace-me", "test")
        for k, v in config.items()
    }

    def run(adapter="export function createSession(){}", **settings):
        args = [sys.executable, str(ROOT / "scripts/package.py")]
        if adapter is not None:
            (tmp_path / "settings.json").write_text(json.dumps(config | settings))
            (tmp_path / "adapter.js").write_text(adapter)
            args += ["--config", "settings.json", "--adapter", "adapter.js"]
        return subprocess.run(args, cwd=tmp_path, text=True, capture_output=True)

    return run


def test_package_modes(build, tmp_path):
    for adapter, name, extra in [
        (None, "awaiting-adapter", set()),
        ("export function createSession(){}", "configured", {"auth-adapter.js", "public-config.json"}),
    ]:
        result = build(adapter)
        assert result.returncode == 0, result.stderr
        with ZipFile(tmp_path / f"release/web-{name}.zip") as archive:
            assert set(archive.namelist()) == {"index.html"} | extra


@pytest.mark.parametrize("settings", [
    {"callbackUrl": "https://app.example.org/auth/callback"},
    {"logoutUrl": "https://app.example.org/sign-in"},
    {"logoutUrl": "https://other.example.org/"},
    {"authDomain": "http://login.example.org"},
    {"apiBaseUrl": "https://user:pass@api.example.org/v1"},
    {"scope": "openid profile"},
    {"adapter": "  "},
    {"adapter": "const clientSecret = 'fake'"},
])
def test_bad_package_inputs(build, settings, tmp_path):
    assert build(**settings).returncode != 0
    assert not (tmp_path / "release/web-configured.zip").exists()


def test_reject_embedded_adapter(build, tmp_path):
    (tmp_path / "frontend/dist-aws/auth-adapter.js").write_text("old")
    assert build(None).returncode != 0


def test_adapter_url_parser_base_is_not_a_network_endpoint(build):
    assert build('export function createSession(){return new URL(value,"http://127.0.0.1")}').returncode == 0
    assert build('fetch("http://127.0.0.1/v1")').returncode != 0
