"""The product's name (OBRIUM, item 0) and the imprint values from the environment (D-159)."""
import json
import re
import shutil
import subprocess
import tomllib
from pathlib import Path

import pytest

from tradinglab.legal import load_settings

ROOT = Path(__file__).resolve().parents[1]
OLD = re.compile(r"Trading Research|trading-research|TradingResearch")
PLACES = ["frontend/index.html", "frontend/package.json", "frontend/src", "frontend/brand", "src", "config",
          "scripts/ui_check.mjs", "run.py", "README.md", "pyproject.toml"]
MAY_NAME_IT = {"frontend/src/terminal/backup.ts"}   # reads save files made under the old name


def files():
    for place in PLACES:
        path = ROOT / place
        yield from (p for p in path.rglob("*") if p.is_file()) if path.is_dir() else ([path] if path.exists() else [])


@pytest.mark.skipif(not (ROOT / "frontend").is_dir(), reason="the engine's copy in the browser has no interface")
def test_the_old_name_is_gone():
    found = []
    for path in files():
        name = path.relative_to(ROOT).as_posix()
        if name in MAY_NAME_IT or ".test." in name or "__pycache__" in name or path.suffix in (".png", ".woff2"):
            continue
        if OLD.search(path.read_text(encoding="utf-8", errors="ignore")):
            found.append(name)
    assert found == []


def test_imprint_values_from_the_environment_win(tmp_path, monkeypatch):
    config = tmp_path / "legal.toml"
    config.write_text('[operator]\nname = ""\naddress = "old"\n', encoding="utf-8")
    assert load_settings(config).missing() == ["name", "email", "country"]
    for key, value in {"NAME": "Erika Mustermann", "EMAIL": "e@example.org", "COUNTRY": "Germany"}.items():
        monkeypatch.setenv(f"IMPRINT_{key}", value)
    loaded = load_settings(config)
    assert loaded.missing() == [] and loaded.operator["address"] == "old"
    assert loaded.to_public_dict()["operator"]["content_responsible"] == "Erika Mustermann"


@pytest.mark.skipif(not shutil.which("node") or not (ROOT / "frontend/scripts/imprint.mjs").exists(), reason="needs node")
def test_the_build_puts_the_imprint_into_the_bundled_settings():
    toml = (ROOT / "config/legal.toml").read_text(encoding="utf-8")
    env = {"IMPRINT_NAME": 'Erika "E." Mustermann', "IMPRINT_ADDRESS": "Musterweg 1, 12345 Ort", "IMPRINT_RESPONSIBLE": ""}
    code = ("import { withImprint } from './frontend/scripts/imprint.mjs';"
            "let t=''; for await (const c of process.stdin) t+=c; process.stdout.write(withImprint(t, JSON.parse(process.argv[1])));")
    made = subprocess.run(["node", "--input-type=module", "-e", code, json.dumps(env)], cwd=ROOT, input=toml,
                          capture_output=True, text=True, encoding="utf-8", check=True).stdout
    operator = tomllib.loads(made)["operator"]
    assert operator["name"] == env["IMPRINT_NAME"] and operator["address"] == env["IMPRINT_ADDRESS"]
    assert operator["content_responsible"] == "" and tomllib.loads(made)["versions"] == tomllib.loads(toml)["versions"]


def test_the_imprint_reminder_points_away_from_the_public_repository():
    """The repository is public: the reminder names the private variables, not config/legal.toml (D-159)."""
    page = (ROOT / "frontend/src/legal/LegalTab.tsx").read_text(encoding="utf-8")
    assert "IMPRINT_NAME" in page
    assert "Enter them in <code>config/legal.toml" not in page
