"""The downloaded market data on this computer: how big it is, a limit, and clearing it (brief item 24).

Only what can be downloaded again is counted or removed: price candles, trades and positioning files.
Recorded order books and gamma snapshots cannot be fetched a second time and are left alone.
"""
from __future__ import annotations

import json
from pathlib import Path

DEFAULT_MB = 500
_DOWNLOADED = ("source=*", "trades", "alt")
_SETTING = "keeper.json"


def _files(root: Path) -> list[Path]:
    return [p for pattern in _DOWNLOADED for top in root.glob(pattern) for p in top.rglob("*") if p.is_file()]


def used(root: Path) -> int:
    return sum(p.stat().st_size for p in _files(root))


def trim(root: Path, limit_bytes: int) -> None:
    """Removes the files written longest ago until the rest fit."""
    files = sorted(((p.stat(), p) for p in _files(root)), key=lambda item: item[0].st_mtime)
    total = sum(stat.st_size for stat, _ in files)
    for stat, path in files:
        if total <= limit_bytes:
            return
        path.unlink(missing_ok=True)
        total -= stat.st_size


def clear(root: Path) -> None:
    trim(root, -1)


def limit_mb(root: Path) -> int:
    try:
        return int(json.loads((root / _SETTING).read_text(encoding="utf-8"))["limit_mb"])
    except (OSError, ValueError, KeyError, TypeError):
        return DEFAULT_MB


def set_limit_mb(root: Path, value: int) -> None:
    root.mkdir(parents=True, exist_ok=True)
    (root / _SETTING).write_text(json.dumps({"limit_mb": value}), encoding="utf-8")


def keep_within_limit(root: Path) -> None:
    trim(root, limit_mb(root) * 1_000_000)
