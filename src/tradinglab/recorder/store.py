"""What the recorder keeps: one SQLite file per UTC day, one compressed block per stream and minute (D-169).

Trades are packed as numbers, everything else as JSON, both compressed. A block is rewritten while its minute runs,
so a crash loses at most the seconds since the last flush, and that time is written down as a gap.
Times are UTC milliseconds.
"""

from __future__ import annotations

import json
import sqlite3
import struct
import zlib
from contextlib import closing
from datetime import datetime, timezone
from pathlib import Path

MINUTE = 60_000
DAY = 86_400_000
TRADE = struct.Struct("<HddB")   # millisecond within the minute, price, quantity, 1 when the seller was the aggressor

Key = tuple[str, str, int]       # kind, symbol, minute


def day_of(ms: int) -> str:
    return datetime.fromtimestamp(ms / 1000, tz=timezone.utc).strftime("%Y-%m-%d")


def _pack(kind: str, minute: int, rows: list[list]) -> bytes:
    if kind == "trades":
        raw = b"".join(TRADE.pack(r[0] - minute, r[1], r[2], r[3]) for r in rows)
    else:
        raw = json.dumps(rows, separators=(",", ":")).encode()
    return zlib.compress(raw, 6)


def _unpack(kind: str, minute: int, data: bytes) -> list[list]:
    raw = zlib.decompress(data)
    if kind == "trades":
        return [[minute + ms, price, qty, sell] for ms, price, qty, sell in TRADE.iter_unpack(raw)]
    return json.loads(raw)


class Store:
    def __init__(self, root: Path, keep_days: int = 14, cap_bytes: int = 5_000_000_000):
        self.root, self.keep_days, self.cap_bytes = Path(root), keep_days, cap_bytes
        self.root.mkdir(parents=True, exist_ok=True)
        self._open: dict[Key, list[list]] = {}
        self._dirty: set[Key] = set()
        with closing(self._state()) as db, db:
            db.execute("CREATE TABLE IF NOT EXISTS gaps (kind TEXT, symbol TEXT, start INTEGER, stop INTEGER, why TEXT)")
            db.execute("CREATE TABLE IF NOT EXISTS alive (kind TEXT, symbol TEXT, at INTEGER, PRIMARY KEY (kind, symbol))")

    def _connect(self, path: Path) -> sqlite3.Connection:
        db = sqlite3.connect(path, timeout=10)
        db.execute("PRAGMA journal_mode=WAL")
        return db

    def _state(self) -> sqlite3.Connection:
        return self._connect(self.root / "state.sqlite")

    def _day(self, day: str) -> sqlite3.Connection:
        db = self._connect(self.root / f"{day}.sqlite")
        db.execute("CREATE TABLE IF NOT EXISTS blocks (kind TEXT, symbol TEXT, minute INTEGER, data BLOB, PRIMARY KEY (kind, symbol, minute))")
        return db

    def _load(self, key: Key) -> list[list]:
        kind, symbol, minute = key
        path = self.root / f"{day_of(minute)}.sqlite"
        if not path.exists():
            return []
        with closing(self._day(day_of(minute))) as db:
            got = db.execute("SELECT data FROM blocks WHERE kind=? AND symbol=? AND minute=?", key).fetchone()
        return _unpack(kind, minute, got[0]) if got else []

    def add(self, kind: str, symbol: str, ts: int, values: tuple) -> None:
        key = (kind, symbol, ts - ts % MINUTE)
        if key not in self._open:
            self._open[key] = self._load(key)
        self._open[key].append([ts, *values])
        self._dirty.add(key)

    def flush(self, now: int) -> None:
        """Writes every changed block and forgets the finished minutes."""
        by_day: dict[str, list[Key]] = {}
        for key in self._dirty:
            by_day.setdefault(day_of(key[2]), []).append(key)
        for day, keys in by_day.items():
            with closing(self._day(day)) as db, db:
                db.executemany("INSERT OR REPLACE INTO blocks VALUES (?, ?, ?, ?)",
                               [(*key, _pack(key[0], key[2], self._open[key])) for key in keys])
        self._dirty.clear()
        for key in [k for k in self._open if k[2] + 2 * MINUTE < now]:
            del self._open[key]

    def read(self, kind: str, symbol: str, start: int, stop: int, limit: int = 1_000_000) -> list[list]:
        """Flushed rows with start <= time < stop, oldest first."""
        rows: list[list] = []
        for path in self.days():
            if not (day_of(start) <= path.stem <= day_of(max(start, stop - 1))):
                continue
            with closing(self._connect(path)) as db:
                blocks = db.execute("SELECT minute, data FROM blocks WHERE kind=? AND symbol=? AND minute>? AND minute<? ORDER BY minute",
                                    (kind, symbol, start - MINUTE, stop))
                for minute, data in blocks:
                    rows.extend(sorted((r for r in _unpack(kind, minute, data) if start <= r[0] < stop), key=lambda r: r[0]))
                    if len(rows) >= limit:
                        return rows[:limit]
        return rows

    # ---- gaps and signs of life ----------------------------------------------------------------

    def gap(self, kind: str, symbol: str, start: int, stop: int, why: str) -> None:
        with closing(self._state()) as db, db:
            db.execute("INSERT INTO gaps VALUES (?, ?, ?, ?, ?)", (kind, symbol, start, stop, why))

    def gaps(self, start: int, stop: int) -> list[dict]:
        with closing(self._state()) as db:
            got = db.execute("SELECT kind, symbol, start, stop, why FROM gaps WHERE stop>=? AND start<=? ORDER BY start", (start, stop)).fetchall()
        return [dict(zip(("kind", "symbol", "from", "to", "why"), row)) for row in got]

    def alive(self, seen: dict[tuple[str, str], int]) -> None:
        with closing(self._state()) as db, db:
            db.executemany("INSERT OR REPLACE INTO alive VALUES (?, ?, ?)", [(k, s, at) for (k, s), at in seen.items()])

    def last_alive(self) -> dict[tuple[str, str], int]:
        with closing(self._state()) as db:
            return {(k, s): at for k, s, at in db.execute("SELECT kind, symbol, at FROM alive")}

    # ---- room ----------------------------------------------------------------------------------

    def days(self) -> list[Path]:
        return sorted(self.root.glob("????-??-??.sqlite"))

    def size(self) -> int:
        return sum(p.stat().st_size for p in self.root.glob("*.sqlite*"))

    def trim(self, now: int) -> None:
        """Removes days older than `keep_days`, then the oldest days until under the cap. Never the current day."""
        oldest, today = day_of(now - (self.keep_days - 1) * DAY), day_of(now)
        for path in self.days():
            if path.stem < today and (path.stem < oldest or self.size() > self.cap_bytes):
                for part in self.root.glob(path.name + "*"):
                    part.unlink(missing_ok=True)
                with closing(self._state()) as db, db:
                    db.execute("DELETE FROM gaps WHERE stop < ?", (int(datetime.fromisoformat(path.stem + "T00:00:00+00:00").timestamp() * 1000) + DAY,))
