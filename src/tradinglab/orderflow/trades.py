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
import re
import threading
import time
import zipfile
from contextlib import contextmanager, nullcontext
from abc import ABC, abstractmethod
from dataclasses import dataclass, field
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from typing import Callable

import numpy as np
import pandas as pd
import pyarrow as pa
import pyarrow.parquet as pq

from ..legal import require_data
from ..browser import IN_BROWSER
from ..fileio import read_parquet_table, write_atomic
from ..contracts import ContractSpec
from ..data.binance_http import DATA_ARCHIVE, FUTURES_API, BytesGetter, JsonGetter, get_bytes, get_json
from ..data.cache import utc_now
from ..data.errors import DataError, DataLimitExceeded, ProviderError, TradeDataNotConfigured
from ..splits import adjust_trades, split_book

log = logging.getLogger(__name__)

TRADE_COLUMNS = ["ts", "trade_id", "price", "size", "side", "trade_count"]
HOUR = timedelta(hours=1)
FINAL_MARGIN = timedelta(minutes=2)   # an hour is final once fetched this long after it ended
LIVE_TTL = timedelta(seconds=30)      # the current hour is topped up at most this often
MAX_NEW_LIVE_MINUTES = 30             # new live-feed minutes per request (a busy hour = 246 calls)
MAX_LIVE_WINDOW_MINUTES = 24 * 60     # live footprints reach back 24 hours; older hours load in the background
BACKGROUND_PACE = 0.25                # pause between background requests: ~50 requests/min with network time, under half of Binance's 2,400 weight/min (20 per request)
BACKGROUND_IDLE = timedelta(minutes=15)  # stop loading when nobody has asked for 15 minutes
PAGE = 1000
SLICE_PAGES = 3                       # requests per background step in the browser (about half a second)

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


def _check_page(page: object) -> list[dict]:
    if not isinstance(page, list):
        raise ProviderError(f"Binance answered with an error instead of trades: {str(page)[:200]}")
    return page


def _rows_frame(rows: list[dict], start_ms: int, end_ms: int) -> pd.DataFrame:
    rows = [r for r in rows if start_ms <= int(r["T"]) < end_ms]
    if not rows:
        return empty_trades()
    return _from_binance_rows([r["T"] for r in rows], [r["a"] for r in rows], [float(r["p"]) for r in rows],
                              [float(r["q"]) for r in rows], [r["f"] for r in rows], [r["l"] for r in rows],
                              [bool(r["m"]) for r in rows])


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
        self._local = threading.local()

    @contextmanager
    def paced(self, seconds: float):
        """Inside this block, wait `seconds` between live-feed requests (background history loading)."""
        self._local.pace = seconds
        try:
            yield
        finally:
            self._local.pace = 0.0

    def day_published(self, symbol: str, day: date) -> bool:
        name = f"{symbol}-trades-{day.isoformat()}.zip"
        return self._bytes(f"{DATA_ARCHIVE}/data/futures/um/daily/trades/{symbol}/{name}.CHECKSUM") is not None

    def fetch_day(self, symbol: str, day: date) -> pd.DataFrame | None:
        """Every individual fill of one UTC day (the per-fill file, not the merged one)."""
        name = f"{symbol}-trades-{day.isoformat()}.zip"
        url = f"{DATA_ARCHIVE}/data/futures/um/daily/trades/{symbol}/{name}"
        archive = self._bytes(url)
        if archive is None:
            return None  # not published yet (usually appears one or two mornings later, UTC)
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

    def fetch_slice(self, symbol: str, start: datetime, end: datetime, after_id: int | None, pages: int) -> tuple[pd.DataFrame, int | None, bool]:
        """Up to `pages` requests of [start, end): the trades, the last id seen and whether that was all of it."""
        start_ms, end_ms = int(start.timestamp() * 1000), int(end.timestamp() * 1000)
        url = f"{FUTURES_API}/fapi/v1/aggTrades"
        rows: list[dict] = []
        done = False
        for _ in range(pages):
            if after_id is None:
                page, _headers = self._json(url, {"symbol": symbol, "startTime": start_ms, "endTime": min(end_ms, start_ms + 3_599_999) - 1, "limit": PAGE})
            else:
                page, _headers = self._json(url, {"symbol": symbol, "fromId": after_id + 1, "limit": PAGE})
            page = _check_page(page)
            rows.extend(page)
            if page:
                after_id = int(page[-1]["a"])
            if len(page) < PAGE or int(page[-1]["T"]) >= end_ms:
                done = True
                break
        return _rows_frame(rows, start_ms, end_ms), after_id, done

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
        while _check_page(page):
            rows.extend(page)
            last = page[-1]
            if len(page) < PAGE or int(last["T"]) >= end_ms:
                break
            pace = getattr(self._local, "pace", 0.0)
            if pace:
                time.sleep(pace)
            page, _ = self._json(url, {"symbol": symbol, "fromId": int(last["a"]) + 1, "limit": PAGE})
        return _rows_frame(rows, start_ms, end_ms)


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
            table = read_parquet_table(path)  # F-059, F-064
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
        write_atomic(path, lambda temporary: pq.write_table(table, temporary))  # F-054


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
    missing_hours: list[datetime] = field(default_factory=list)  # left to background loading (defer mode)
    gaps: list[tuple[datetime, datetime]] = field(default_factory=list)  # the parts of those hours still without trades


@dataclass
class _SliceJob:
    """One hour being loaded a few requests at a time. Nothing is stored until it is complete."""
    spec: ContractSpec
    hour: datetime
    frames: list[pd.DataFrame] = field(default_factory=list)
    last_id: int | None = None
    checked_daily_file: bool = False


class HistoryLoader:
    """Loads missing live-feed hours in the background, newest first, at a gentle pace (D-086).

    The live feed is slow (a busy BTC hour = ~250 requests, F-024) and rate-limited, so a 24-hour
    window cannot be fetched while the page waits. The footprint shows what is ready and asks for
    the rest; this thread fills it in and the page picks it up on its next refresh. Hours stay in
    the hourly cache, so they are only downloaded once.
    """

    def __init__(self, service: "TradeService", pace: float = BACKGROUND_PACE):
        self.service, self.pace = service, pace
        self._lock = threading.Lock()
        self._pending: dict[str, tuple[ContractSpec, set[datetime]]] = {}
        self._last_request: dict[str, datetime] = {}
        self._started: float | None = None   # when the current loading run began (monotonic)
        self._done = 0                        # hours finished in the current run
        self.last_error: dict[str, str] = {}
        self._thread: threading.Thread | None = None
        self._job: _SliceJob | None = None    # the hour being loaded in slices (browser only)

    def schedule(self, spec: ContractSpec, hours: list[datetime]) -> None:
        with self._lock:
            entry = self._pending.setdefault(spec.symbol, (spec, set()))
            entry[1].update(hours)
            self._last_request[spec.symbol] = self.service.clock()
            if IN_BROWSER:
                return  # no threads in the browser: the page's engine calls step() while idle (D-092)
            if self._thread is None or not self._thread.is_alive():
                self._thread = threading.Thread(target=self._run, name="footprint-history", daemon=True)
                self._thread.start()

    def cancel(self, symbol: str) -> None:
        """Stop loading older hours of one market; what is loaded stays (OBRIUM item 3)."""
        with self._lock:
            self._pending.pop(symbol, None)
            if self._job is not None and self._job.spec.symbol == symbol:
                self._job = None

    def has_pending(self) -> bool:
        with self._lock:
            return self._job is not None or any(hours for _, hours in self._pending.values())

    def pending(self, symbol: str) -> int:
        with self._lock:
            entry = self._pending.get(symbol)
            return (len(entry[1]) if entry else 0) + (1 if self._job and self._job.spec.symbol == symbol else 0)

    def eta_minutes(self, symbol: str) -> float:
        """From actual throughput (hours finished / time elapsed), so every delay is included."""
        if self._started is not None and self._done:
            per_hour = (time.monotonic() - self._started) / self._done
        else:
            per_hour = 120.0  # before the first hour finishes: a measured typical BTC hour (D-086)
        return round(self.pending(symbol) * per_hour / 60, 1)

    def _next(self) -> tuple[ContractSpec, datetime] | None:
        with self._lock:
            now = self.service.clock()
            for symbol, (spec, hours) in list(self._pending.items()):
                if not hours or now - self._last_request.get(symbol, now) > BACKGROUND_IDLE:
                    del self._pending[symbol]  # done, or nobody is looking any more
                    continue
                hour = max(hours)
                hours.discard(hour)
                return spec, hour
            return None

    def step(self) -> str:
        """Load one pending hour. Returns "done" (nothing left), "ok" or "error" (back off before the next)."""
        if self._started is None:
            self._started, self._done = time.monotonic(), 0
        job = self._next()
        if job is None:
            self._started = None
            return "done"
        spec, hour = job
        adapter = self.service.adapter_for(spec)
        try:
            paced = adapter.paced(self.pace) if hasattr(adapter, "paced") else nullcontext()
            with paced:
                self.service.get_trades(spec, hour, min(hour + HOUR, self.service.clock()), max_new_minutes=None)
            self._done += 1
            self.last_error.pop(spec.symbol, None)
            return "ok"
        except DataError as exc:
            self.last_error[spec.symbol] = str(exc)
            log.warning("footprint history %s %s: %s", spec.symbol, hour, exc)
            return "error"

    def slice_step(self) -> str:
        """Like step(), but only a few requests at a time, so a busy hour cannot hold up the charts (F-074)."""
        if self._started is None:
            self._started, self._done = time.monotonic(), 0
        if self._job is None:
            job = self._next()
            if job is None:
                self._started = None
                return "done"
            self._job = _SliceJob(*job)
        job = self._job
        symbol = job.spec.symbol
        try:
            if not self.service.load_slice(job):
                return "more"
            self._job = None
            self._done += 1
            self.last_error.pop(symbol, None)
            return "ok"
        except Exception as exc:  # any fault: report it, drop this hour, carry on with the others later
            self._job = None
            self.last_error[symbol] = str(exc)
            log.warning("footprint history %s %s: %s", symbol, job.hour, exc)
            return "error"

    def _run(self) -> None:
        self._started = None
        while True:
            status = self.step()
            if status == "done":
                return
            if status == "error":
                time.sleep(30)  # back off, then carry on with the other hours


class TradeService:
    def __init__(self, adapters: dict[str, TradeAdapter], root: Path, clock: Callable[[], datetime] = utc_now):
        self.adapters = adapters
        self.store = TradeStore(root)
        self.clock = clock
        self.history = HistoryLoader(self)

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

    def latest_exact_day(self, spec: ContractSpec, day: date, back: int = 4) -> date | None:
        """``day``, or the newest earlier day whose exact file is available (F-079); None if none of them is."""
        return next((d for k in range(back + 1) if self.exact_day_available(spec, d := day - timedelta(days=k))), None)

    def load_slice(self, job: _SliceJob) -> bool:
        """A few requests of one complete past hour; True once the hour is stored."""
        require_data("binance")  # D-091
        adapter = self.adapter_for(job.spec)
        symbol = job.spec.binance_symbol or job.spec.symbol
        now = self.clock()  # before the request: trades up to this moment are in the answer
        end = job.hour + HOUR
        whole_past_day = job.hour.date() < now.date()
        if not hasattr(adapter, "fetch_slice") or (whole_past_day and not job.checked_daily_file and adapter.day_published(symbol, job.hour.date())):
            self.get_trades(job.spec, job.hour, end, max_new_minutes=None)  # the daily file
            return True
        job.checked_daily_file = True
        frame, job.last_id, done = adapter.fetch_slice(symbol, job.hour, end, job.last_id, SLICE_PAGES)
        if len(frame):
            job.frames.append(frame)
        if not done:
            return False
        full = pd.concat(job.frames, ignore_index=True) if job.frames else empty_trades()
        full = full.drop_duplicates("trade_id", keep="last").sort_values(["ts", "trade_id"]).reset_index(drop=True)
        last = int(full["trade_id"].iloc[-1]) if len(full) else None
        self.store.write(adapter.name, symbol, job.hour, HourPartition(full, now, now >= end + FINAL_MARGIN, last, None))
        return True

    def get_trades(self, spec: ContractSpec, start: datetime, end: datetime,
                   max_new_minutes: float | None | str = "default", defer: bool = False) -> TradesResult:
        """Trades in [start, end). Live-feed downloads are limited to `max_new_minutes` of new data
        per call (None: no limit). With defer=True, whole hours beyond the limit are not refused but
        listed in `missing_hours` for background loading (D-086)."""
        require_data("binance")  # D-091
        if max_new_minutes == "default":
            max_new_minutes = MAX_NEW_LIVE_MINUTES  # read at call time (tests and settings can change it)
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
        for hour in sorted(stale, reverse=True):  # newest first: the most recent data matters most
            existing = parts[hour]
            lo, hi = needed_from(hour), min(hour + HOUR, now)
            extend = existing is not None and (existing.covered_from or hour) <= lo
            cost = 0.0 if extend else (hi - lo).total_seconds() / 60
            if defer and max_new_minutes is not None and new_minutes + cost > max_new_minutes:
                result.missing_hours.append(hour)
                room = max_new_minutes - new_minutes
                if existing is not None and existing.covered_from is not None:
                    plans.append((hour, existing, existing.covered_from, hi, True))  # top up what is there
                elif existing is None and hour == hours[-1] and room > 0:
                    # The unfinished hour is never left empty: its newest minutes now, the rest in the background.
                    plans.append((hour, None, hi - timedelta(minutes=room), hi, False))
                    new_minutes += room
                continue
            new_minutes += cost
            plans.append((hour, existing, lo, hi, extend))
        if not defer and max_new_minutes is not None and new_minutes > max_new_minutes:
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
            result.trades = adjust_trades(combined.sort_values(["ts", "trade_id"], kind="stable").reset_index(drop=True), split_book().of(symbol))
        for hour in result.missing_hours:
            p = parts[hour]
            result.gaps.append((hour, p.covered_from if p is not None and p.covered_from else hour + HOUR))
        # Coverage: complete hours to their end; the newest hour only as far as it was fetched.
        covered = end
        for hour in hours:
            p = parts[hour]
            if p is None:
                if hour in result.missing_hours:
                    continue  # a known gap being loaded in the background, not "incomplete"
                covered = min(covered, hour)
            elif p.fetched_at < hour + HOUR:
                covered = min(covered, p.fetched_at)   # an hour fetched after its end holds back nothing (F-092)
        result.covered_until = covered
        approximate = [max(hour, start) for hour in hours if parts[hour] is not None and not parts[hour].exact]
        result.approximate_from = min(approximate) if approximate else None
        return result
