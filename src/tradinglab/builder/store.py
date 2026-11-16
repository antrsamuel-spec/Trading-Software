"""Saved builder strategies: one JSON file each in <project>/strategies/ (versioned with the code, D-067).

Set TRADING_STRATEGIES_DIR to use another folder (tests do).
"""
from __future__ import annotations

import json
import os
import re
from datetime import datetime, timezone
from pathlib import Path

from ..data.errors import InvalidRequest, NotFound
from ..fileio import read_retry, write_atomic
from ..settings import CONFIG_DIR
from .spec import validate

SLUG = re.compile(r"^[a-z0-9][a-z0-9_-]{0,63}$")


def strategies_dir() -> Path:
    override = os.environ.get("TRADING_STRATEGIES_DIR")
    return Path(override) if override else CONFIG_DIR.parent / "strategies"


def slugify(name: str) -> str:
    slug = re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")[:64]
    return slug or "strategy"


def _path(slug: str) -> Path:
    if not SLUG.match(slug):
        raise InvalidRequest(f"Invalid strategy id {slug!r}: use lower-case letters, digits, '-' and '_'.")
    return strategies_dir() / f"{slug}.json"


def list_saved() -> list[dict]:
    out = []
    for path in sorted(strategies_dir().glob("*.json")):
        try:
            data = json.loads(read_retry(lambda: path.read_text(encoding="utf-8")))
            out.append({"slug": path.stem, "name": data["definition"]["name"], "saved_at": data.get("saved_at"),
                        "description": data["definition"].get("description", "")})
        except (OSError, ValueError, KeyError):
            out.append({"slug": path.stem, "name": f"{path.stem} (unreadable file)", "saved_at": None, "description": ""})
    return out


def load(slug: str) -> dict:
    path = _path(slug)
    if not path.exists():
        raise NotFound(f"No saved strategy '{slug}'.")
    data = json.loads(read_retry(lambda: path.read_text(encoding="utf-8")))
    return validate(data["definition"])


def save(definition: dict, slug: str | None = None) -> tuple[str, dict]:
    try:
        defn = validate(definition)
    except (ValueError, TypeError) as exc:
        raise InvalidRequest(str(exc)) from None
    slug = slug or slugify(defn["name"])
    path = _path(slug)
    payload = {"format": 1, "saved_at": datetime.now(timezone.utc).isoformat(timespec="seconds"), "definition": defn}
    text = json.dumps(payload, indent=2, sort_keys=False) + "\n"
    write_atomic(path, lambda temporary: temporary.write_text(text, encoding="utf-8", newline="\n"))  # F-054
    return slug, defn


def delete(slug: str) -> None:
    path = _path(slug)
    if not path.exists():
        raise NotFound(f"No saved strategy '{slug}'.")
    path.unlink()
