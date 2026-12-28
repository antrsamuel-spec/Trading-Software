"""Hourly recorder of Deribit options snapshots, so gamma levels can be backtested later (D-061).

Deribit's free API has no history of open interest; the only way to get one is to
save the snapshot ourselves. One Parquet file per currency per UTC hour:

    <cache>/gamma_snapshots/currency=BTC/date=2026-11-11/14.parquet

A file holds the full chain as Deribit reported it (strike, type, expiry, open
interest, mark IV, underlying price) plus `as_of`, Deribit's own timestamp. The
recorder never rewrites an hour that already has a file. It only runs while the
app runs; `scripts/record_gamma.py` records once, for a scheduled task.
"""
from __future__ import annotations

import json
import logging
import threading
from dataclasses import dataclass
from datetime import datetime, timezone
from pathlib import Path
from typing import Callable

import pandas as pd

from ..data.errors import DataError
from ..fileio import read_parquet_frame, write_atomic

CURRENCIES = ("BTC", "ETH")
COLUMNS = ["instrument_name", "strike", "option_type", "expiration_timestamp", "contract_size",
           "open_interest", "mark_iv", "underlying_price"]
CHECK_SECONDS = 60
RETRY_SECONDS = 300
log = logging.getLogger(__name__)


def snapshot_path(root: Path, currency: str, hour: datetime) -> Path:
    return root / f"currency={currency}" / f"date={hour:%Y-%m-%d}" / f"{hour:%H}.parquet"


def record_once(source, root: Path, now: datetime, currencies=CURRENCIES) -> list[Path]:
    """Save the current snapshot for every currency whose current UTC hour has no file yet."""
    hour = now.astimezone(timezone.utc).replace(minute=0, second=0, microsecond=0)
    written = []
    for currency in currencies:
        path = snapshot_path(root, currency, hour)
        if path.exists():
            continue
        snap = source.snapshot(currency)
        frame = snap.chain[COLUMNS].copy()
        frame["as_of"] = pd.Timestamp(snap.as_of)
        frame["spot"] = snap.spot
        write_atomic(path, lambda temporary, f=frame: f.to_parquet(temporary, index=False))  # never half-written (F-054)
        written.append(path)
    return written


@dataclass
class RecordingSummary:
    snapshots: int
    first: str | None
    last: str | None

    def to_dict(self) -> dict:
        return {"snapshots": self.snapshots, "first": self.first, "last": self.last}


def summary(root: Path, currency: str) -> RecordingSummary:
    files = sorted((root / f"currency={currency}").glob("date=*/*.parquet"))
    if not files:
        return RecordingSummary(0, None, None)

    def stamp(p: Path) -> str:
        return f"{p.parent.name[5:]}T{p.stem}:00Z"

    return RecordingSummary(len(files), stamp(files[0]), stamp(files[-1]))


def load_snapshots(root: Path, currency: str) -> pd.DataFrame:
    """Every recorded snapshot for a currency, oldest first, with an `hour` column."""
    files = sorted((root / f"currency={currency}").glob("date=*/*.parquet"))
    frames = []
    for p in files:
        frame = read_parquet_frame(p)  # F-059, F-064
        frame["hour"] = pd.Timestamp(f"{p.parent.name[5:]}T{p.stem}:00", tz="UTC")
        frames.append(frame)
    return pd.concat(frames, ignore_index=True) if frames else pd.DataFrame(columns=COLUMNS + ["as_of", "spot", "hour"])


REACH = 0.4              # strikes within 40 % of the price ...
AHEAD_MS = 200 * 86400_000  # ... that end within 200 days: about 97 % of all gamma


def recorded_times(root: Path, currency: str) -> list[int]:
    """Start of every recorded hour in milliseconds, oldest first."""
    files = sorted((root / f"currency={currency}").glob("date=*/*.parquet"))
    return [int(datetime.fromisoformat(f"{p.parent.name[5:]}T{p.stem}:00+00:00").timestamp() * 1000) for p in files]


def books_of_day(root: Path, currency: str, day: str) -> str:
    """The recorded hours of one UTC day as JSON: per hour the time, the price and [strike, call, iv, expiry, open interest, basis]."""
    books = []
    for path in sorted((root / f"currency={currency}" / f"date={day}").glob("*.parquet")):
        frame = read_parquet_frame(path)
        spot, stamp = float(frame["spot"].iloc[0]), int(pd.Timestamp(frame["as_of"].iloc[0]).timestamp() * 1000)
        near = frame[(frame["open_interest"] > 0) & (frame["mark_iv"] > 0) & ((frame["strike"] / spot - 1).abs() <= REACH)
                     & (frame["expiration_timestamp"] > stamp) & (frame["expiration_timestamp"] - stamp <= AHEAD_MS)]
        rows = zip(near["strike"], near["option_type"], near["mark_iv"], near["expiration_timestamp"], near["open_interest"], near["underlying_price"] / spot)
        books.append({"time": stamp, "price": spot, "options": [[float(k), int(kind == "call"), round(float(iv) / 100, 5), int(end), float(oi), round(float(basis), 6)] for k, kind, iv, end, oi, basis in rows]})
    return json.dumps({"coin": currency, "day": day, "books": books}, separators=(",", ":"))


class GammaRecorder:
    """Background thread: checks every minute, records once per UTC hour, retries after failures."""

    def __init__(self, source, root: Path, clock: Callable[[], datetime] = lambda: datetime.now(timezone.utc)):
        self.source, self.root, self.clock = source, root, clock
        self._stop = threading.Event()
        self._thread: threading.Thread | None = None
        self.last_error: str | None = None

    def start(self) -> None:
        self._thread = threading.Thread(target=self._run, name="gamma-recorder", daemon=True)
        self._thread.start()

    def stop(self) -> None:
        self._stop.set()

    def _run(self) -> None:
        while not self._stop.is_set():
            wait = CHECK_SECONDS
            try:
                record_once(self.source, self.root, self.clock())
                self.last_error = None
            except (DataError, OSError, KeyError, ValueError) as exc:
                self.last_error = str(exc)
                log.warning("gamma recorder: %s (retrying in %ss)", exc, RETRY_SECONDS)
                wait = RETRY_SECONDS
            self._stop.wait(wait)
