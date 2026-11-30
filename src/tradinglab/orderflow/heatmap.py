"""Liquidity heatmap (Phase 13, D-096): where resting orders sat in Binance's order book over time.

Two free, public sources (Binance USD-M futures), both drawn behind the candles:

  book   The order book itself (GET /fapi/v1/depth: up to 1000 price levels a side, weight 20).
         Binance offers no free history of the full book, so it is SAMPLED while a chart shows the
         heatmap (every SAMPLE_SECONDS at most), grouped into price rows (the footprint row size),
         averaged per minute and kept for RETENTION_DAYS. Fine detail, but only from the moment
         you start watching, and only near the price (1000 levels of BTC span about +/-0.2 %).
  bands  Binance's daily depth archive (data.binance.vision bookDepth, checksum-verified): about
         every 30 seconds, the resting quantity and notional within 0.2, 1, 2, 3, 4 and 5 % of the
         price on each side. History for every day Binance has published (the next morning, UTC),
         but coarse: six bands a side, measured from a price the file does not state. The
         frontend draws them around each bar's typical price (high + low + close) / 3.

Every value is the AVERAGE resting notional (USD) over the minutes of a bar that were sampled.
Display only: nothing here feeds a backtest (resting orders can be cancelled at any moment, and
the book history is partial). Times are UTC; a bar's cells are keyed by its OPEN time.
"""
from __future__ import annotations

import io
import math
import time as _time
from dataclasses import dataclass, field
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from typing import Callable

import pandas as pd

from ..altdata.sources import verified_csv
from ..data.binance_http import DATA_ARCHIVE, FUTURES_API, get_bytes, get_json
from ..data.errors import InvalidRequest
from ..fileio import read_parquet_frame, write_atomic
from ..data.cache import utc_now

DEPTH_LIMIT = 1000            # price levels per side per sample (the most Binance returns)
SAMPLE_SECONDS = 5.0          # a second request within this many seconds reuses the last sample
RETENTION_DAYS = 7            # recorded book minutes older than this are deleted
BANDS_MAX_DAYS = 14           # depth-band history shown at most this far back
BANDS_NEW_DAYS_PER_CALL = 3   # archive days downloaded per request; the rest on the next refresh
BANDS_RETRY_SECONDS = 1800    # a recent day not yet published is asked for again after this
BAND_EDGES = (0.2, 1.0, 2.0, 3.0, 4.0, 5.0)   # percent from the price (bookDepth's levels)
MAX_CELLS = 400_000           # refuse a response bigger than this (ask for fewer days)


def _floor(seconds: int, step: int) -> int:
    return seconds - seconds % step


@dataclass
class Sample:
    """One order-book snapshot grouped into price rows: {row index: quantity} per side."""
    as_of: datetime
    row: float
    bids: dict[int, float]
    asks: dict[int, float]
    best_bid: float | None
    best_ask: float | None
    levels: int


def group_levels(levels: list, row: float) -> dict[int, float]:
    """[[price, qty], ...] -> {floor(price / row): total qty}. Row k covers [k*row, (k+1)*row)."""
    out: dict[int, float] = {}
    for price, qty in levels:
        p, q = float(price), float(qty)
        if q <= 0:
            continue
        k = math.floor(p / row + 1e-9)
        out[k] = out.get(k, 0.0) + q
    return out


@dataclass
class _Minute:
    minute: int                       # epoch seconds of the minute's start
    row: float
    samples: int = 0
    sums: dict[tuple[int, int], float] = field(default_factory=dict)   # (side, k) -> summed qty; side +1 ask, -1 bid


class BookRecorder:
    """Samples the order book and stores per-minute averages, one CSV file per symbol and UTC day.

    Line format: minute (epoch s), side (+1 ask, -1 bid), row index k, row size, average quantity.
    The minute being sampled stays in memory until the next minute starts; reads include it.
    """

    def __init__(self, root: Path, json_getter=get_json, clock: Callable[[], datetime] = utc_now,
                 monotonic: Callable[[], float] = _time.monotonic):
        self.root = root
        self._json, self.clock, self._mono = json_getter, clock, monotonic
        self._open: dict[str, _Minute] = {}
        self._last: dict[str, tuple[float, Sample]] = {}
        self._pruned: date | None = None

    def path(self, symbol: str, day: date) -> Path:
        return self.root / symbol / f"{day.isoformat()}.csv"

    def sample(self, symbol: str, binance_symbol: str, row: float) -> Sample:
        """Take one snapshot now (or reuse one from the last SAMPLE_SECONDS) and add it to its minute."""
        last = self._last.get(symbol)
        if last and self._mono() - last[0] < SAMPLE_SECONDS and last[1].row == row:
            return last[1]
        body, _ = self._json(f"{FUTURES_API}/fapi/v1/depth", {"symbol": binance_symbol, "limit": DEPTH_LIMIT})
        stamp = body.get("T") or body.get("E")
        as_of = datetime.fromtimestamp(stamp / 1000, tz=timezone.utc) if stamp else self.clock()
        bids, asks = body.get("bids", []), body.get("asks", [])
        snap = Sample(as_of=as_of, row=row, bids=group_levels(bids, row), asks=group_levels(asks, row),
                      best_bid=float(bids[0][0]) if bids else None, best_ask=float(asks[0][0]) if asks else None,
                      levels=len(bids) + len(asks))
        self._last[symbol] = (self._mono(), snap)
        self._add(symbol, snap)
        return snap

    def _add(self, symbol: str, snap: Sample) -> None:
        minute = _floor(int(snap.as_of.timestamp()), 60)
        current = self._open.get(symbol)
        if current is not None and (current.minute != minute or current.row != snap.row):
            if minute < current.minute:
                return   # an out-of-order sample: ignore rather than rewrite a finished minute
            self._flush(symbol, current)
            current = None
        if current is None:
            current = self._open[symbol] = _Minute(minute, snap.row)
        current.samples += 1
        for side, rows in ((-1, snap.bids), (1, snap.asks)):
            for k, q in rows.items():
                current.sums[(side, k)] = current.sums.get((side, k), 0.0) + q
        self._prune()

    @staticmethod
    def _lines(m: _Minute) -> str:
        return "".join(f"{m.minute},{side},{k},{m.row:.12g},{total / m.samples:.8g}\n"
                       for (side, k), total in sorted(m.sums.items()))

    def _flush(self, symbol: str, m: _Minute) -> None:
        if not m.samples:
            return
        day = datetime.fromtimestamp(m.minute, tz=timezone.utc).date()
        path = self.path(symbol, day)
        path.parent.mkdir(parents=True, exist_ok=True)
        with path.open("a", encoding="ascii") as handle:
            handle.write(self._lines(m))

    def flush_all(self) -> None:
        for symbol, m in list(self._open.items()):
            self._flush(symbol, m)
        self._open.clear()

    def _prune(self) -> None:
        today = self.clock().date()
        if self._pruned == today or not self.root.exists():
            return
        self._pruned = today
        cutoff = today - timedelta(days=RETENTION_DAYS)
        for file in self.root.glob("*/*.csv"):
            try:
                if date.fromisoformat(file.stem) < cutoff:
                    file.unlink(missing_ok=True)
            except ValueError:
                continue

    def minutes(self, symbol: str, start: datetime, end: datetime) -> pd.DataFrame:
        """Recorded minutes in [start, end): columns minute, side, k, row, qty (average quantity)."""
        frames = []
        day = start.date()
        while day <= end.date():
            path = self.path(symbol, day)
            if path.exists():
                frames.append(pd.read_csv(path, names=["minute", "side", "k", "row", "qty"],
                                          dtype={"minute": "int64", "side": "int8", "k": "int64", "row": "float64",
                                                 "qty": "float64"}))
            day += timedelta(days=1)
        current = self._open.get(symbol)
        if current is not None and current.samples:
            frames.append(pd.read_csv(io.StringIO(self._lines(current)), names=["minute", "side", "k", "row", "qty"]))
        if not frames:
            return pd.DataFrame({"minute": [], "side": [], "k": [], "row": [], "qty": []})
        out = pd.concat(frames, ignore_index=True)
        lo, hi = int(start.timestamp()), int(end.timestamp())
        out = out[(out["minute"] >= lo) & (out["minute"] < hi)]
        # A minute written twice (a page reloaded within the minute) keeps its last version.
        return out.drop_duplicates(["minute", "side", "k", "row"], keep="last").reset_index(drop=True)


def book_cells(minutes: pd.DataFrame, step: int, row: float) -> dict:
    """Average resting notional per bar and price row. Rows recorded at another size are re-binned to `row`.

    A bar's value is the mean over the minutes of that bar that were sampled; a row missing from a
    sampled minute counts as zero there. Returns columnar lists: t (bar open, epoch s), k (row index:
    the row covers [k*row, (k+1)*row)), v (USD; negative = bids), and minutes sampled per bar.
    """
    if minutes.empty:
        return {"t": [], "k": [], "v": [], "bar_minutes": {}}
    m = minutes.copy()
    price = (m["k"] + 0.5) * m["row"]
    m["k"] = (price / row + 1e-9).apply(math.floor).astype("int64")
    m["usd"] = m["qty"] * price
    m["bar"] = m["minute"] - m["minute"] % step
    sampled = m.groupby("bar")["minute"].nunique()
    summed = m.groupby(["bar", "side", "k"], sort=True)["usd"].sum().reset_index()
    summed["usd"] = summed["usd"] / summed["bar"].map(sampled)
    signed = summed["usd"] * summed["side"]
    return {"t": summed["bar"].astype(int).tolist(), "k": summed["k"].astype(int).tolist(),
            "v": [round(float(v), 2) for v in signed], "bar_minutes": {int(b): int(n) for b, n in sampled.items()}}


class DepthBands:
    """Binance's bookDepth daily archive, parsed once per day into the cache (Parquet)."""

    def __init__(self, root: Path, bytes_getter=get_bytes, clock: Callable[[], datetime] = utc_now,
                 monotonic: Callable[[], float] = _time.monotonic):
        self.root = root
        self._bytes, self.clock, self._mono = bytes_getter, clock, monotonic
        self._missing: dict[tuple[str, date], float] = {}

    def path(self, symbol: str, day: date) -> Path:
        return self.root / symbol / f"{day.isoformat()}.parquet"

    def _absent_marker(self, symbol: str, day: date) -> Path:
        return self.root / symbol / f"{day.isoformat()}.none"

    def cached(self, symbol: str, day: date) -> pd.DataFrame | None | bool:
        """The day's rows, False if Binance never published it, None if not fetched yet."""
        if self.path(symbol, day).exists():
            return read_parquet_frame(self.path(symbol, day))
        if self._absent_marker(symbol, day).exists():
            return False
        return None

    def fetch(self, symbol: str, day: date) -> pd.DataFrame | None:
        """Download, verify and cache one day. None if Binance has not published it (yet)."""
        key = (symbol, day)
        if key in self._missing and self._mono() - self._missing[key] < BANDS_RETRY_SECONDS:
            return None
        name = f"{symbol}-bookDepth-{day.isoformat()}.zip"
        raw = verified_csv(self._bytes, f"{DATA_ARCHIVE}/data/futures/um/daily/bookDepth/{symbol}/{name}", name)
        if raw is None:
            self._missing[key] = self._mono()
            if (self.clock().date() - day).days > 3:   # long published elsewhere: this market has no archive that day
                marker = self._absent_marker(symbol, day)
                marker.parent.mkdir(parents=True, exist_ok=True)
                marker.write_text("not published by Binance\n", encoding="ascii")
            return None
        frame = pd.read_csv(io.BytesIO(raw))
        out = pd.DataFrame({
            "ts": pd.to_datetime(frame["timestamp"], utc=True).dt.as_unit("ns"),
            "pct": frame["percentage"].astype("float64"),
            "notional": frame["notional"].astype("float64"),
        }).sort_values(["ts", "pct"]).reset_index(drop=True)
        write_atomic(self.path(symbol, day), lambda tmp: out.to_parquet(tmp, index=False))
        return out


def band_cells(frame: pd.DataFrame, step: int) -> dict:
    """Per bar: average notional in each band between consecutive levels (0-0.2 %, 0.2-1 %, ... 4-5 %).

    Columnar lists: t (bar open), lo and hi (percent from the price; negative = below = bids), v (USD).
    """
    if frame.empty:
        return {"t": [], "lo": [], "hi": [], "v": []}
    f = frame.copy()
    f["bar"] = (f["ts"].astype("int64") // 1_000_000_000)
    f["bar"] = f["bar"] - f["bar"] % step
    mean = f.groupby(["bar", "pct"])["notional"].mean().unstack("pct").sort_index()
    t, lo, hi, v = [], [], [], []
    for sign in (-1, 1):
        previous_edge, previous = 0.0, None
        for edge in BAND_EDGES:
            column = sign * edge
            match = [c for c in mean.columns if abs(c - column) < 1e-9]
            if not match:
                continue
            cumulative = mean[match[0]]
            band = cumulative if previous is None else (cumulative - previous)
            for bar, value in band.items():
                if pd.isna(value):
                    continue
                t.append(int(bar))
                lo.append(sign * previous_edge if sign > 0 else sign * edge)
                hi.append(sign * edge if sign > 0 else sign * previous_edge)
                v.append(round(max(float(value), 0.0), 2))
            previous_edge, previous = edge, cumulative
    return {"t": t, "lo": lo, "hi": hi, "v": v}


def interval_seconds(interval: str) -> int:
    from ..data.schema import interval_delta
    return int(interval_delta(interval).total_seconds())


def check_window(start: datetime, end: datetime) -> None:
    if end <= start:
        raise InvalidRequest("The heatmap window is empty: 'end' must be after 'start'.")
