"""Trade-level data: the interface, the Binance implementation, and an hourly cache.

Canonical trades frame (in time order):
  ts           datetime64[ns, UTC]  when it happened
  trade_id     int64                provider's id, increasing (not necessarily contiguous)
  price        float64
  size         float64              coins
  side         str                  "buy" = buyer was the aggressor (lifted the ask),
                                    "sell" = seller was the aggressor (hit the bid),
                                    "unknown" = provider didn't say
  trade_count  int64                individual fills in this row (1 for exact data)

`is_buyer_maker = true` means the buyer was resting, so the SELLER was the aggressor.

Two Binance sources, with different accuracy (F-025):
  * Past UTC days: the daily "trades" files, ONE ROW PER FILL, checksum verified.
    Footprints built from them match Binance's own bars exactly (verified on
    288 bars a day for BTC and ETH: volume, buy volume, trade count, OHLC).
  * Today or unpublished days: the free live endpoint only offers aggTrades, which
    MERGE fills under one timestamp. A few fills then land in the neighbouring
    bar, and the fill count is an estimate (ids have gaps). Marked approximate.
Both are cached as one Parquet file per UTC hour.
"""
from __future__ import annotations

import hashlib
import io
import json
import logging
import os
import re
import uuid
import zipfile
from abc import ABC, abstractmethod
from dataclasses import dataclass, field
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from typing import Callable

import numpy as np
import pandas as pd
import pyarrow as pa
import pyarrow.parquet as pq

from ..contracts import ContractSpec
from ..data.binance_http import DATA_ARCHIVE, FUTURES_API, BytesGetter, JsonGetter, get_bytes, get_json
from ..data.cache import utc_now
from ..data.errors import DataLimitExceeded, ProviderError, TradeDataNotConfigured

log = logging.getLogger(__name__)

TRADE_COLUMNS = ["ts", "trade_id", "price", "size", "side", "trade_count"]
HOUR = timedelta(hours=1)
FINAL_MARGIN = timedelta(minutes=2)   # an hour is final once fetched this long after it ended
LIVE_TTL = timedelta(seconds=30)      # the current hour is topped up at most this often
MAX_NEW_LIVE_MINUTES = 30             # new live-feed minutes per request (a busy hour = 246 calls)
PAGE = 1000

_ARROW_SCHEMA = pa.schema([
    ("ts", pa.timestamp("ns", tz="UTC")),
    ("trade_id", pa.int64()),
    ("price", pa.float64()),
    ("size", pa.float64()),
    ("side", pa.string()),
    ("trade_count", pa.int64()),
])


def empty_trades() -> pd.DataFrame:
    return pd.DataFrame({
        "ts": pd.Series(dtype="datetime64[ns, UTC]"), "trade_id": pd.Series(dtype="int64"),
        "price": pd.Series(dtype="float64"), "size": pd.Series(dtype="float64"),
        "side": pd.Series(dtype="object"), "trade_count": pd.Series(dtype="int64"),
    })


def _from_binance_rows(ts_ms, agg_id, price, quantity, first_id, last_id, buyer_is_maker) -> pd.DataFrame:
    frame = pd.DataFrame({
        "ts": pd.to_datetime(np.asarray(ts_ms, dtype="int64"), unit="ms", utc=True).as_unit("ns"),
        "trade_id": np.asarray(agg_id, dtype="int64"),
        "price": np.asarray(price, dtype="float64"),
        "size": np.asarray(quantity, dtype="float64"),
        "side": np.where(np.asarray(buyer_is_maker, dtype=bool), "sell", "buy"),
        "trade_count": np.asarray(last_id, dtype="int64") - np.asarray(first_id, dtype="int64") + 1,
    })
    return frame.sort_values(["ts", "trade_id"], kind="stable").reset_index(drop=True)


# ---- the interface ------------------------------------------------------------------
class TradeAdapter(ABC):
    """A source of individual trades with aggressor side."""

    name: str

    def ensure_ready(self) -> None:
        """Raise a DataError explaining the fix if this source cannot be used."""

    @abstractmethod
    def fetch_day(self, symbol: str, day: date) -> pd.DataFrame | None:
        """Every trade of one complete UTC day, or None if the provider hasn't published it."""

    def day_published(self, symbol: str, day: date) -> bool:
        """Whether the complete file for ``day`` exists yet (cheap check, F-036)."""
        return True

    @abstractmethod
    def fetch_live(self, symbol: str, start: datetime, end: datetime, after_id: int | None = None) -> pd.DataFrame:
        """Trades in [start, end); with after_id, only trades whose id is larger."""


class BinanceTradeAdapter(TradeAdapter):
    name = "binance"

    def __init__(self, json_getter: JsonGetter = get_json, bytes_getter: BytesGetter = get_bytes):
        self._json = json_getter
        self._bytes = bytes_getter

    def day_published(self, symbol: str, day: date) -> bool:
        name = f"{symbol}-trades-{day.isoformat()}.zip"
        return self._bytes(f"{DATA_ARCHIVE}/data/futures/um/daily/trades/{symbol}/{name}.CHECKSUM") is not None

    def fetch_day(self, symbol: str, day: date) -> pd.DataFrame | None:
        """Every individual fill of one UTC day (the per-fill file, not the merged one)."""
        name = f"{symbol}-trades-{day.isoformat()}.zip"
        url = f"{DATA_ARCHIVE}/data/futures/um/daily/trades/{symbol}/{name}"
        archive = self._bytes(url)
        if archive is None:
            return None  # not published yet (usually appears the next morning, UTC)
        checksum = self._bytes(url + ".CHECKSUM")
        if checksum is None:
            raise ProviderError(f"Binance published {name} without its checksum file; refusing to use it unverified.")
        expected = checksum.decode().split()[0].lower()
        actual = hashlib.sha256(archive).hexdigest()
        if actual != expected:
            raise ProviderError(f"{name} failed its checksum (expected {expected[:12]}, got {actual[:12]}). "
                                "The download was damaged; try again.")
        with zipfile.ZipFile(io.BytesIO(archive)) as bundle:
            with bundle.open(bundle.namelist()[0]) as handle:
                text = handle.read()
        has_header = not text[:1].isdigit()  # older files have no header row
        raw = pd.read_csv(io.BytesIO(text), header=0 if has_header else None,
                          names=None if has_header else ["id", "price", "qty", "quote_qty", "time", "is_buyer_maker"])
        maker = raw["is_buyer_maker"]
        if maker.dtype != bool:
            maker = maker.astype(str).str.lower().eq("true")
        # One row per fill: first id = last id, so the fill count is exactly 1.
        return _from_binance_rows(raw["time"], raw["id"], raw["price"], raw["qty"], raw["id"], raw["id"], maker)

    def fetch_live(self, symbol: str, start: datetime, end: datetime, after_id: int | None = None) -> pd.DataFrame:
        start_ms, end_ms = int(start.timestamp() * 1000), int(end.timestamp() * 1000)
        url = f"{FUTURES_API}/fapi/v1/aggTrades"
        rows: list[dict] = []
        if after_id is None:
            # The endpoint accepts a time window of under one hour.
            page, _ = self._json(url, {"symbol": symbol, "startTime": start_ms,
                                       "endTime": min(end_ms, start_ms + 3_599_999) - 1, "limit": PAGE})
        else:
            page, _ = self._json(url, {"symbol": symbol, "fromId": after_id + 1, "limit": PAGE})
        while page:
            rows.extend(page)
            last = page[-1]
            if len(page) < PAGE or int(last["T"]) >= end_ms:
                break
            page, _ = self._json(url, {"symbol": symbol, "fromId": int(last["a"]) + 1, "limit": PAGE})
        rows = [r for r in rows if start_ms <= int(r["T"]) < end_ms]
        if not rows:
            return empty_trades()
        return _from_binance_rows([r["T"] for r in rows], [r["a"] for r in rows], [float(r["p"]) for r in rows],
                                  [float(r["q"]) for r in rows], [r["f"] for r in rows], [r["l"] for r in rows],
                                  [bool(r["m"]) for r in rows])


# ---- hourly cache -----------------------------------------------------------------------
@dataclass
class HourPartition:
    trades: pd.DataFrame
    fetched_at: datetime
    final: bool
    last_trade_id: int | None
    covered_from: datetime | None = None  # live hours may start partway; None = from the hour's start
    exact: bool = False                   # True: per-fill daily file; False: merged live trades


class TradeStore:
    """One Parquet file per source / symbol / UTC hour. Writes are atomic."""

    def __init__(self, root: Path):
        self.root = Path(root)

    def path(self, source: str, symbol: str, hour: datetime) -> Path:
        safe = re.sub(r"[^A-Za-z0-9]", "_", symbol)
        return (self.root / f"source={source}" / f"symbol={safe}" / f"date={hour.date().isoformat()}"
                / f"hour={hour.hour:02d}.parquet")

    def read(self, source: str, symbol: str, hour: datetime) -> HourPartition | None:
        path = self.path(source, symbol, hour)
        if not path.exists():
            return None
        try:
            table = pq.read_table(path)
            meta = json.loads(table.schema.metadata[b"tradinglab"].decode())
            frame = table.cast(_ARROW_SCHEMA).to_pandas()
        except (OSError, KeyError, TypeError, ValueError, pa.ArrowException) as exc:
            log.warning("Ignoring unreadable trade file %s: %s", path, exc)
            return None
        covered_from = meta.get("covered_from")
        return HourPartition(frame, datetime.fromisoformat(meta["fetched_at"]), bool(meta["final"]),
                             meta.get("last_trade_id"),
                             datetime.fromisoformat(covered_from) if covered_from else None,
                             bool(meta.get("exact", False)))

    def write(self, source: str, symbol: str, hour: datetime, partition: HourPartition) -> None:
        path = self.path(source, symbol, hour)
        path.parent.mkdir(parents=True, exist_ok=True)
        table = pa.Table.from_pandas(partition.trades[TRADE_COLUMNS], schema=_ARROW_SCHEMA, preserve_index=False)
        meta = json.dumps({"fetched_at": partition.fetched_at.isoformat(), "final": partition.final,
                           "last_trade_id": partition.last_trade_id,
                           "covered_from": partition.covered_from.isoformat() if partition.covered_from else None,
                           "exact": partition.exact})
        table = table.replace_schema_metadata({b"tradinglab": meta.encode()})
        temporary = path.with_suffix(f".{uuid.uuid4().hex}.tmp")
        try:
            pq.write_table(table, temporary)
            os.replace(temporary, path)
        finally:
            temporary.unlink(missing_ok=True)


def _floor_hour(moment: datetime) -> datetime:
    return moment.astimezone(timezone.utc).replace(minute=0, second=0, microsecond=0)


@dataclass
class TradesResult:
    trades: pd.DataFrame
    covered_until: datetime          # every trade before this moment is included
    hours_from_cache: int = 0
    hours_from_daily_files: int = 0
    hours_from_live: int = 0
    warnings: list[str] = field(default_factory=list)
    approximate_from: datetime | None = None  # trades from here on came merged from the live feed


class TradeService:
    def __init__(self, adapters: dict[str, TradeAdapter], root: Path, clock: Callable[[], datetime] = utc_now):
        self.adapters = adapters
        self.store = TradeStore(root)
        self.clock = clock

    def adapter_for(self, spec: ContractSpec) -> TradeAdapter:
        if not spec.trade_source or spec.trade_source not in self.adapters:
            raise TradeDataNotConfigured(
                f"Trade data not configured for {spec.symbol}. Footprints need every individual trade with "
                "its aggressor side, and no free source of that exists for CME futures. Configure a paid "
                "trade-data provider (for example Databento), or use BTC or ETH, which use Binance's free data."
            )
        adapter = self.adapters[spec.trade_source]
        adapter.ensure_ready()
        return adapter

    def exact_day_available(self, spec: ContractSpec, day: date) -> bool:
        """True if every hour of ``day`` is cached from the exact file, or the provider has published it."""
        adapter = self.adapter_for(spec)
        symbol = spec.binance_symbol or spec.symbol
        start = datetime(day.year, day.month, day.day, tzinfo=timezone.utc)
        cached = [self.store.read(adapter.name, symbol, start + HOUR * k) for k in range(24)]
        if all(p is not None and p.exact for p in cached):
            return True
        return adapter.day_published(symbol, day)

    def get_trades(self, spec: ContractSpec, start: datetime, end: datetime) -> TradesResult:
        adapter = self.adapter_for(spec)
        symbol = spec.binance_symbol or spec.symbol
        now = self.clock()
        end = min(end, now)
        if start >= end:
            raise DataLimitExceeded("The requested window is empty or entirely in the future.")
        hours = []
        cursor = _floor_hour(start)
        while cursor < end:
            hours.append(cursor)
            cursor += HOUR
        parts = {h: self.store.read(adapter.name, symbol, h) for h in hours}
        result = TradesResult(empty_trades(), end)
        today = now.date()

        def needed_from(hour: datetime) -> datetime:
            return max(hour, start)

        def is_stale(hour: datetime) -> bool:
            p = parts[hour]
            if p is None:
                return True
            if p.covered_from is not None and p.covered_from > needed_from(hour):
                return True  # cached from later in the hour than this request needs
            if not p.exact and hour.date() < today and now - p.fetched_at >= LIVE_TTL:
                return True  # approximate live data for a past day: try the exact daily file
            return not p.final and now - p.fetched_at >= LIVE_TTL

        stale = [h for h in hours if is_stale(h)]
        result.hours_from_cache = len(hours) - len(stale)

        # Whole past days: one daily file covers 24 hours at once.
        for day in sorted({h.date() for h in stale if h.date() < today}):
            day_frame = adapter.fetch_day(symbol, day)
            if day_frame is None:
                result.warnings.append(f"Binance hasn't published the {day} file yet; used the live feed instead.")
                continue
            fetched = self.clock()
            for hour_index in range(24):
                hour = datetime(day.year, day.month, day.day, hour_index, tzinfo=timezone.utc)
                rows = day_frame[(day_frame["ts"] >= hour) & (day_frame["ts"] < hour + HOUR)]
                last = int(rows["trade_id"].iloc[-1]) if len(rows) else None
                exact_part = HourPartition(rows.reset_index(drop=True), fetched, True, last, None, exact=True)
                self.store.write(adapter.name, symbol, hour, exact_part)
                if hour in parts:
                    parts[hour] = exact_part
                    if hour in stale:
                        stale.remove(hour)
                        result.hours_from_daily_files += 1

        # Live feed: only the part of each hour this request needs. A busy BTC hour
        # was measured at 246 requests and 223 s, so new live spans are capped (F-024).
        plans = []
        new_minutes = 0.0
        for hour in stale:
            existing = parts[hour]
            lo, hi = needed_from(hour), min(hour + HOUR, now)
            extend = existing is not None and (existing.covered_from or hour) <= lo
            if not extend:
                new_minutes += (hi - lo).total_seconds() / 60
            plans.append((hour, existing, lo, hi, extend))
        if new_minutes > MAX_NEW_LIVE_MINUTES:
            raise DataLimitExceeded(
                f"That needs {new_minutes:.0f} minutes of trades from Binance's live feed, which is slow "
                f"(a busy hour takes several minutes). The limit is {MAX_NEW_LIVE_MINUTES} new minutes per "
                "request: choose a shorter live window, or a past day, which loads from fast daily files."
            )
        for hour, existing, lo, hi, extend in plans:
            if extend and existing.exact:
                extend = False  # never mix exact per-fill rows with merged live rows
            if extend:
                fresh = adapter.fetch_live(symbol, lo, hi, existing.last_trade_id)
                frame = pd.concat([existing.trades, fresh], ignore_index=True)
                covered_from = existing.covered_from
            else:
                frame = adapter.fetch_live(symbol, lo, hi)
                covered_from = None if lo == hour else lo
            fetched = self.clock()
            frame = frame.drop_duplicates("trade_id", keep="last").sort_values(["ts", "trade_id"]).reset_index(drop=True)
            last = int(frame["trade_id"].iloc[-1]) if len(frame) else (existing.last_trade_id if existing else None)
            final = covered_from is None and fetched >= hour + HOUR + FINAL_MARGIN
            partition = HourPartition(frame, fetched, final, last, covered_from)
            self.store.write(adapter.name, symbol, hour, partition)
            parts[hour] = partition
            result.hours_from_live += 1

        frames = [p.trades for p in parts.values() if p is not None and len(p.trades)]
        if frames:
            combined = pd.concat(frames, ignore_index=True)
            combined = combined[(combined["ts"] >= pd.Timestamp(start)) & (combined["ts"] < pd.Timestamp(end))]
            result.trades = combined.sort_values(["ts", "trade_id"], kind="stable").reset_index(drop=True)
        # Coverage: complete hours to their end; the newest hour only as far as it was fetched.
        covered = end
        for hour in hours:
            p = parts[hour]
            if p is None:
                covered = min(covered, hour)
            elif not p.final:
                covered = min(covered, p.fetched_at, hour + HOUR)
        result.covered_until = covered
        approximate = [max(hour, start) for hour in hours if parts[hour] is not None and not parts[hour].exact]
        result.approximate_from = min(approximate) if approximate else None
        return result
