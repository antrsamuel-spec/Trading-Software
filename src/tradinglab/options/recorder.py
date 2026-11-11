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

import logging
import threading
from dataclasses import dataclass
from datetime import datetime, timezone
from pathlib import Path
from typing import Callable

import pandas as pd

from ..data.errors import DataError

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
        path.parent.mkdir(parents=True, exist_ok=True)
        tmp = path.with_suffix(".tmp")
        frame.to_parquet(tmp, index=False)
        tmp.replace(path)  # never leave a half-written file under the real name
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
        frame = pd.read_parquet(p)
        frame["hour"] = pd.Timestamp(f"{p.parent.name[5:]}T{p.stem}:00", tz="UTC")
        frames.append(frame)
    return pd.concat(frames, ignore_index=True) if frames else pd.DataFrame(columns=COLUMNS + ["as_of", "spot", "hour"])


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
