"""Writes frontend/src/legal/licenses.json: every open-source package the app uses, with its licence (D-091, LG-23).

    python scripts/licenses.py           write the list (run with the project's venv Python)
    python scripts/licenses.py --check   exit 1 if the list does not match the lock files (run.py test)

Browser packages come from frontend/package-lock.json (production dependencies only: those are the
ones sent to every visitor). Server packages come from requirements.txt; their licences are read from
the installed package metadata when available, and from the stored list otherwise, so --check works
without the venv.
"""
from __future__ import annotations

import json
import re
import sys
from importlib import metadata
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "frontend" / "src" / "legal" / "licenses.json"
LOCK = ROOT / "frontend" / "package-lock.json"
REQUIREMENTS = ROOT / "requirements.txt"
TEST_ONLY = {"pytest", "iniconfig", "pluggy", "pygments", "colorama"}  # used for tests, never by the app
# Packages whose installed metadata carries no licence field; checked by hand on their project pages.
KNOWN = {"peewee": "MIT"}

NORMALISE = {
    "MIT License": "MIT", "MIT": "MIT", "BSD License": "BSD", "BSD-3-Clause": "BSD-3-Clause", "BSD-2-Clause": "BSD-2-Clause",
    "Apache Software License": "Apache-2.0", "Apache-2.0": "Apache-2.0", "Apache License 2.0": "Apache-2.0",
    "Mozilla Public License 2.0 (MPL 2.0)": "MPL-2.0", "MPL-2.0": "MPL-2.0", "ISC License (ISCL)": "ISC", "ISC": "ISC",
    "Python Software Foundation License": "PSF-2.0", "PSF-2.0": "PSF-2.0",
}


def npm_packages() -> list[dict]:
    lock = json.loads(LOCK.read_text(encoding="utf-8"))
    out = []
    for key, info in lock["packages"].items():
        if not key or info.get("dev") or info.get("devOptional"):
            continue
        out.append({"name": key.split("node_modules/")[-1], "version": info.get("version", ""), "license": info.get("license", "unknown"),
                    "where": "browser"})
    return sorted(out, key=lambda p: p["name"].lower())


def python_license(name: str) -> str | None:
    try:
        meta = metadata.metadata(name)
    except metadata.PackageNotFoundError:
        return None
    expr = meta.get("License-Expression")
    if expr:
        return expr.strip()
    classifiers = [c.split("::")[-1].strip() for c in meta.get_all("Classifier") or [] if c.startswith("License ::")]
    if classifiers:
        return " / ".join(sorted({NORMALISE.get(c, c) for c in classifiers}))
    text = (meta.get("License") or "").strip()
    if text and len(text) < 40:
        return NORMALISE.get(text, text)
    return "see package" if text else None


def python_packages(previous: dict[str, str]) -> list[dict]:
    out = []
    for line in REQUIREMENTS.read_text(encoding="utf-8").splitlines():
        m = re.match(r"^([A-Za-z0-9_.\-]+)==([^\s;#]+)", line.strip())
        if not m or m.group(1).lower() in TEST_ONLY:
            continue
        name, version = m.groups()
        licence = KNOWN.get(name.lower()) or python_license(name) or previous.get(name.lower()) or "unknown"
        out.append({"name": name, "version": version, "license": licence, "where": "server"})
    return sorted(out, key=lambda p: p["name"].lower())


def build() -> dict:
    previous = {}
    if OUT.exists():
        previous = {p["name"].lower(): p["license"] for p in json.loads(OUT.read_text(encoding="utf-8"))["packages"] if p["where"] == "server"}
    packages = npm_packages() + python_packages(previous)
    return {"generated_from": ["frontend/package-lock.json", "requirements.txt"], "packages": packages}


def main() -> int:
    data = build()
    text = json.dumps(data, indent=1, ensure_ascii=False) + "\n"
    if "--check" in sys.argv:
        current = json.loads(OUT.read_text(encoding="utf-8")) if OUT.exists() else None
        strip = lambda d: [(p["name"], p["version"], p["where"]) for p in d["packages"]] if d else None
        if strip(current) != strip(data):
            print("frontend/src/legal/licenses.json is out of date. Run: python scripts/licenses.py (with the project's venv)")
            return 1
        print(f"Licence list up to date: {len(data['packages'])} packages.")
        return 0
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(text, encoding="utf-8", newline="\n")
    unknown = [p["name"] for p in data["packages"] if p["license"] in ("unknown", "see package")]
    print(f"Wrote {OUT.relative_to(ROOT)}: {len(data['packages'])} packages" + (f"; check by hand: {', '.join(unknown)}" if unknown else ""))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
