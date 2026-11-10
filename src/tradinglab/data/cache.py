"""Local Parquet cache, one file per source / symbol / interval / UTC date.

  <root>/source=yfinance/symbol=ES_F/interval=5m/date=2026-11-09.parquet

Rules (reasons in DECISIONS.md D-005 and D-006):

  * Only completed bars are ever stored.
  * A partition is "final" once fetched at least FINALITY_MARGIN after its UTC day
    ended. Final partitions are never requested from the provider again.
  * A non-final partition (today, usually) is refreshed at most once per TTL.
  * New data is merged into a partition, so rows older than a provider's history
    limit are kept for as long as the cache exists.
  * An empty response never marks a day as having no data; it may be a failure.
"""
from __future__ import annotations

import json
import logging
import os
import re
import uuid
from dataclasses import asdict, dataclass, field
from datetime import date, datetime, time, timedelta, timezone
from pathlib import Path
from typing import Callable

import pandas as pd
import pyarrow as pa
import pyarrow.parquet as pq

from .adapters.base import BarAdapter
from .errors import DataLimitExceeded, ProviderError
from .schema import COLUMNS, empty_bars, interval_delta

log = logging.getLogger(__name__)

FINALITY_MARGIN = timedelta(hours=2)
DEFAULT_TTL = timedelta(seconds=60)
_META_KEY = b"tradinglab"

_ARROW_SCHEMA = pa.schema([
    ("ts", pa.timestamp("ns", tz="UTC")),
    ("open", pa.float64()),
    ("high", pa.float64()),
    ("low", pa.float64()),
    ("close", pa.float64()),
    ("volume", pa.float64()),  # decimal: crypto trades in 0.001 steps
])


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


def _day_start(day: date) -> datetime:
    return datetime.combine(day, time.min, tzinfo=timezone.utc)


def _day_end(day: date) -> datetime:
    return _day_start(day) + timedelta(days=1)


def _days_in(start: datetime, end: datetime) -> list[date]:
    first = start.astimezone(timezone.utc).date()
    last = (end.astimezone(timezone.utc) - timedelta(microseconds=1)).date()
    return [first + timedelta(days=n) for n in range((last - first).days + 1)]


def _contiguous_runs(days: list[date]) -> list[list[date]]:
    runs: list[list[date]] = []
    for day in days:
        if runs and day == runs[-1][-1] + timedelta(days=1):
            runs[-1].append(day)
        else:
            runs.append([day])
    return runs


@dataclass
class Partition:
    bars: pd.DataFrame
    fetched_at: datetime
    final: bool


@dataclass
class CacheStats:
    days_total: int = 0
    days_from_cache: int = 0
    days_fetched: int = 0
    provider_calls: int = 0

    def to_dict(self) -> dict:
        return asdict(self)


@dataclass
class CachedBars:
    bars: pd.DataFrame
    stats: CacheStats
    warnings: list[str] = field(default_factory=list)


class ParquetBarStore:
    """Reads and writes single-day partitions. Writes are atomic."""

    def __init__(self, root: Path):
        self.root = Path(root)
        self._final: dict[Path, Partition] = {}  # final partitions never change

    def path(self, source: str, symbol: str, interval: str, day: date) -> Path:
        safe_symbol = re.sub(r"[^A-Za-z0-9]", "_", symbol)
        return (self.root / f"source={source}" / f"symbol={safe_symbol}"
                / f"interval={interval}" / f"date={day.isoformat()}.parquet")

    def read(self, source: str, symbol: str, interval: str, day: date) -> Partition | None:
        path = self.path(source, symbol, interval, day)
        if path in self._final:
            return self._final[path]
        if not path.exists():
            return None
        try:
            table = pq.read_table(path)
            meta = json.loads(table.schema.metadata[_META_KEY].decode())
            table = table.cast(_ARROW_SCHEMA)
        except (OSError, KeyError, TypeError, ValueError, pa.ArrowException) as exc:
            log.warning("Ignoring unreadable cache file %s: %s", path, exc)
            return None
        frame = table.to_pandas().set_index("ts").sort_index()
        frame.index = frame.index.as_unit("ns")
        frame = empty_bars() if frame.empty else frame[COLUMNS]
        partition = Partition(frame, datetime.fromisoformat(meta["fetched_at"]), bool(meta["final"]))
        if partition.final:
            self._final[path] = partition
        return partition

    def write(self, source: str, symbol: str, interval: str, day: date, partition: Partition) -> None:
        path = self.path(source, symbol, interval, day)
        path.parent.mkdir(parents=True, exist_ok=True)
        meta = json.dumps({"fetched_at": partition.fetched_at.isoformat(), "final": partition.final})
        bars = partition.bars.astype({"volume": "float64"})
        table = pa.Table.from_pandas(bars.reset_index(), schema=_ARROW_SCHEMA, preserve_index=False)
        table = table.replace_schema_metadata({_META_KEY: meta.encode()})
        temporary = path.with_suffix(f".{uuid.uuid4().hex}.tmp")
        try:
            pq.write_table(table, temporary)
            os.replace(temporary, path)
        finally:
            temporary.unlink(missing_ok=True)
        if partition.final:
            self._final[path] = partition
        else:
            self._final.pop(path, None)


class BarCache:
    def __init__(self, root: Path, clock: Callable[[], datetime] = utc_now, ttl: timedelta = DEFAULT_TTL):
        self.store = ParquetBarStore(root)
        self._clock = clock
        self._ttl = ttl

    def _needs_refresh(self, partition: Partition | None, now: datetime) -> bool:
        if partition is None:
            return True
        return not partition.final and now - partition.fetched_at >= self._ttl

    def get_bars(self, adapter: BarAdapter, symbol: str, interval: str,
                 start: datetime, end: datetime) -> CachedBars:
        delta = interval_delta(interval)
        now = self._clock()
        end = min(end, now)
        if start >= end:
            return CachedBars(empty_bars(), CacheStats())

        days = _days_in(start, end)
        source = adapter.name
        partitions = {d: self.store.read(source, symbol, interval, d) for d in days}
        to_fetch = [d for d in days if self._needs_refresh(partitions[d], now)]

        earliest = adapter.earliest_available(interval, now)
        if earliest is not None:
            beyond_limit = [d for d in to_fetch if _day_end(d) <= earliest]
            missing = [d for d in beyond_limit if partitions[d] is None]
            if missing:
                raise DataLimitExceeded(
                    f"{source} cannot serve {interval} bars for {symbol} from {missing[0]}: "
                    f"its history for this interval starts at {earliest.date()} and the local "
                    "cache has no copy. Narrow the range or use a provider with deeper history."
                )
            to_fetch = [d for d in to_fetch if d not in beyond_limit]

        stats = CacheStats(days_total=len(days))
        warnings: list[str] = []
        for run in _contiguous_runs(to_fetch):
            window_start = _day_start(run[0])
            truncated = earliest is not None and window_start < earliest
            if truncated:
                window_start = earliest
            window_end = min(_day_end(run[-1]), self._clock())
            if window_start >= window_end:
                continue
            stats.provider_calls += 1
            try:
                response = adapter.fetch_bars(symbol, interval, window_start, window_end)
            except ProviderError as exc:
                if not any(partitions[d] is not None for d in days):
                    raise
                log.warning("Refresh failed, serving cache: %s", exc)
                warnings.append(f"Refresh from {source} failed; showing cached data. ({exc})")
                continue
            fetched_at = self._clock()
            response = self._completed_only(response, delta, fetched_at, adapter.provisional_grace)
            stored = self._store(source, symbol, interval, run, response, fetched_at,
                                 run[0] if truncated else None, partitions)
            stats.days_fetched += stored

        stats.days_from_cache = stats.days_total - stats.days_fetched
        frames = [p.bars for p in partitions.values() if p is not None and not p.bars.empty]
        if not frames:
            return CachedBars(empty_bars(), stats, warnings)
        combined = pd.concat(frames).sort_index()
        selected = combined[(combined.index >= pd.Timestamp(start)) & (combined.index < pd.Timestamp(end))]
        return CachedBars(selected, stats, warnings)

    @staticmethod
    def _completed_only(frame: pd.DataFrame, delta: pd.Timedelta, fetched_at: datetime,
                        grace: timedelta) -> pd.DataFrame:
        if frame.empty:
            return frame
        if frame.index[-1] + delta > pd.Timestamp(fetched_at - grace):
            frame = frame.iloc[:-1]
        return frame[frame.index + delta <= pd.Timestamp(fetched_at)]

    def _store(self, source: str, symbol: str, interval: str, run: list[date], response: pd.DataFrame,
               fetched_at: datetime, truncated_day: date | None,
               partitions: dict[date, Partition | None]) -> int:
        if response.empty:
            return 0  # may be a provider failure; recording it would poison the cache
        first_day = response.index[0].date()
        last_day = response.index[-1].date()
        by_day = {day: rows for day, rows in response.groupby(response.index.date)}
        stored = 0
        for day in run:
            rows = by_day.get(day)
            existing = partitions[day]
            if rows is None:
                # Inside the response's span, a day with no rows truly had no bars.
                final = first_day < day < last_day and day != truncated_day
                merged = empty_bars() if existing is None else existing.bars
            else:
                final = fetched_at >= _day_end(day) + FINALITY_MARGIN and day != truncated_day
                merged = rows.astype({"volume": "float64"})  # same dtype as a re-read from Parquet
                if existing is not None and not existing.bars.empty:
                    merged = pd.concat([existing.bars, rows])
                    merged = merged[~merged.index.duplicated(keep="last")].sort_index()
            partition = Partition(merged, fetched_at, final)
            self.store.write(source, symbol, interval, day, partition)
            partitions[day] = partition
            stored += 1
        return stored
