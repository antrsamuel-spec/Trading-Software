"""Saved portfolios: one JSON file each in <project>/portfolios/ (TRADING_PORTFOLIOS_DIR overrides)."""
from __future__ import annotations

import json
import os
import re
from datetime import datetime, timezone
from pathlib import Path

from .data.errors import InvalidRequest, NotFound
from .fileio import read_retry, write_atomic
from .settings import CONFIG_DIR

SLUG = re.compile(r"^[a-z0-9][a-z0-9_-]{0,63}$")


def portfolios_dir() -> Path:
    override = os.environ.get("TRADING_PORTFOLIOS_DIR")
    return Path(override) if override else CONFIG_DIR.parent / "portfolios"


def _path(slug: str) -> Path:
    if not SLUG.match(slug):
        raise InvalidRequest(f"Invalid portfolio id {slug!r}: use lower-case letters, digits, '-' and '_'.")
    return portfolios_dir() / f"{slug}.json"


def slugify(name: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")[:64] or "portfolio"


def list_saved() -> list[dict]:
    out = []
    for path in sorted(portfolios_dir().glob("*.json")):
        try:
            data = json.loads(read_retry(lambda: path.read_text(encoding="utf-8")))
            out.append({"slug": path.stem, "name": data["portfolio"]["name"], "legs": len(data["portfolio"]["legs"])})
        except (OSError, ValueError, KeyError):
            out.append({"slug": path.stem, "name": f"{path.stem} (unreadable file)", "legs": 0})
    return out


def load(slug: str) -> dict:
    path = _path(slug)
    if not path.exists():
        raise NotFound(f"No saved portfolio '{slug}'.")
    return json.loads(read_retry(lambda: path.read_text(encoding="utf-8")))["portfolio"]


def save(portfolio: dict, slug: str | None = None) -> str:
    name = str(portfolio.get("name") or "").strip()
    if not name:
        raise InvalidRequest("Give the portfolio a name.")
    slug = slug or slugify(name)
    path = _path(slug)
    payload = {"format": 1, "saved_at": datetime.now(timezone.utc).isoformat(timespec="seconds"), "portfolio": portfolio}
    text = json.dumps(payload, indent=2) + "\n"
    write_atomic(path, lambda temporary: temporary.write_text(text, encoding="utf-8", newline="\n"))  # F-054
    return slug


def delete(slug: str) -> None:
    path = _path(slug)
    if not path.exists():
        raise NotFound(f"No saved portfolio '{slug}'.")
    path.unlink()
