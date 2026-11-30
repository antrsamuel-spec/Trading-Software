"""Cached access to positioning and volatility data, and look-ahead-free alignment to bars (D-080).

Cache (Parquet under <cache>/alt/): metrics per UTC day, funding per month, DVOL per
month. A day or month is stored only once it is complete and published; the current
month's funding and DVOL, and today's metrics, are fetched live and kept in memory for 5 minutes.

Alignment rule (the look-ahead guard for this data): a bar may use a value only if the
value was public STRICTLY BEFORE the bar closed (known_at < bar open + interval). The
strategy decides at the close and its orders fill at the next bar's open, so nothing
published at or after the decision moment can leak in. Values older than a maximum age
(metrics 30 minutes, funding 9 hours, DVOL 3 hours) are treated as missing rather than
carried across data gaps.
"""
from __future__ import annotations

import time
from concurrent.futures import ThreadPoolExecutor
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from typing import Callable

import pandas as pd

from ..legal import require_data
from ..contracts import ContractSpec
from ..data.errors import DataLimitExceeded, InvalidRequest
from ..data.schema import interval_delta
from ..data.cache import utc_now
from ..browser import IN_BROWSER
from ..fileio import read_parquet_frame, write_atomic
from .sources import DVOL_START, LIVE_METRICS_DAYS, METRICS_START, BinancePositioning, DeribitVolatility

MAX_AGE = {"metrics": pd.Timedelta(minutes=30), "funding": pd.Timedelta(hours=9), "dvol": pd.Timedelta(hours=3)}
ALT_COLUMNS = ("alt_oi", "alt_oi_value", "alt_top_account_ls", "alt_top_position_ls", "alt_account_ls", "alt_taker_ls",
               "alt_funding", "alt_funding_hours", "alt_dvol")
MAX_DAYS = 1100
LIVE_TTL = 300.0  # live data refreshes every 5 minutes
DOWNLOAD_THREADS = 8


class AltDataNotConfigured(InvalidRequest):
    http_status = 503
    code = "alt_data_not_configured"


def _month_start(d: date) -> date:
    return d.replace(day=1)


def _months(start: date, end: date) -> list[date]:
    out, cursor = [], _month_start(start)
    while cursor <= end:
        out.append(cursor)
        cursor = (cursor + timedelta(days=32)).replace(day=1)
    return out


class AltDataService:
    def __init__(self, root: Path, positioning=None, volatility=None, clock: Callable[[], datetime] = utc_now):
        self.root = root
        self.positioning = positioning or BinancePositioning()
        self.volatility = volatility or DeribitVolatility()
        self.clock = clock
        self._live: dict[tuple, tuple[float, pd.DataFrame]] = {}

    # ---- cache helpers --------------------------------------------------------------------
    def _path(self, kind: str, key: str, part: str) -> Path:
        return self.root / kind / key / f"{part}.parquet"

    def _cached(self, path: Path, fetch: Callable[[], pd.DataFrame | None], final: bool) -> pd.DataFrame | None:
        if path.exists():
            return read_parquet_frame(path)  # F-059, F-064
        frame = fetch()
        if frame is not None and final:
            write_atomic(path, lambda temporary: frame.to_parquet(temporary))  # F-054
        return frame

    def _live_cached(self, key: tuple, fetch: Callable[[], pd.DataFrame]) -> pd.DataFrame:
        hit = self._live.get(key)
        if hit and time.monotonic() - hit[0] < LIVE_TTL:
            return hit[1]
        frame = fetch()
        self._live[key] = (time.monotonic(), frame)
        return frame

    # ---- per source -----------------------------------------------------------------------
    def metrics(self, symbol: str, start: date, end: date, warnings: list[str]) -> pd.DataFrame:
        now = self.clock()
        today = now.date()
        days = [start + timedelta(days=k) for k in range((end - start).days + 1)]
        archived = [d for d in days if METRICS_START <= d < today]

        def one(d: date):
            return self._cached(self._path("metrics", symbol, d.isoformat()), lambda: self.positioning.metrics_day(symbol, d), final=True)

        if IN_BROWSER:  # no threads in the browser (D-092)
            frames = [one(d) for d in archived]
        else:
            with ThreadPoolExecutor(DOWNLOAD_THREADS) as pool:
                frames = list(pool.map(one, archived))
        missing = [d for d, f in zip(archived, frames) if f is None]
        # Today, and recent days whose file is not out yet, come from the live statistics (F-050 convention).
        live_days = sorted({d for d in missing if (today - d).days <= LIVE_METRICS_DAYS} | ({today} if end >= today else set()))
        if live_days:
            begin = datetime(live_days[0].year, live_days[0].month, live_days[0].day, tzinfo=timezone.utc)
            live = self._live_cached(("metrics", symbol, begin), lambda: self.positioning.metrics_live(symbol, begin, now))
            frames.append(live)
            missing = [d for d in missing if d not in live_days]
            warnings.append(f"Positioning for {', '.join(str(d) for d in live_days)} comes from Binance's live statistics "
                            "(the daily file is published the next morning); same numbers, checked by scripts/verify_alt_data.py.")
        if missing:
            warnings.append(f"Positioning data not published for {len(missing)} day(s) (latest missing {missing[-1]}); "
                            "those bars have no positioning values.")
        if start < METRICS_START:
            warnings.append(f"Positioning data starts {METRICS_START}; earlier bars have none.")
        got = [f for f in frames if f is not None and len(f)]
        return pd.concat(got).sort_index() if got else pd.DataFrame(columns=list(ALT_COLUMNS[:6]))

    def funding(self, symbol: str, start: date, end: date) -> pd.DataFrame:
        now = self.clock()
        current = _month_start(now.date())
        frames = []
        for m in _months(start, end):
            if m < current:
                f = self._cached(self._path("funding", symbol, f"{m:%Y-%m}"), lambda m=m: self.positioning.funding_month(symbol, m.year, m.month),
                                 final=True)
                if f is None:  # last month's file appears a few days into the new month: use the live endpoint
                    begin = datetime(m.year, m.month, 1, tzinfo=timezone.utc)
                    f = self._live_cached(("funding", symbol, m), lambda b=begin: self.positioning.funding_recent(symbol, b))
            else:
                begin = datetime(m.year, m.month, 1, tzinfo=timezone.utc)
                f = self._live_cached(("funding", symbol, m), lambda b=begin: self.positioning.funding_recent(symbol, b))
            frames.append(f)
        out = pd.concat(frames).sort_index() if frames else pd.DataFrame(columns=["alt_funding", "alt_funding_hours"])
        return out[~out.index.duplicated(keep="last")]

    def dvol(self, currency: str, start: date, end: date) -> pd.DataFrame:
        now = self.clock()
        frames = []
        for m in _months(max(start, DVOL_START.date()), end):
            begin = datetime(m.year, m.month, 1, tzinfo=timezone.utc)
            finish = datetime((m + timedelta(days=32)).year, (m + timedelta(days=32)).month, 1, tzinfo=timezone.utc)
            if finish + timedelta(hours=2) <= now:
                f = self._cached(self._path("dvol", currency, f"{m:%Y-%m}"),
                                 lambda b=begin, e=finish: self.volatility.dvol_hourly(currency, b, e), final=True)
            else:
                f = self._live_cached(("dvol", currency, m), lambda b=begin: self.volatility.dvol_hourly(currency, b, now))
            frames.append(f)
        return pd.concat(frames).sort_index() if frames else pd.DataFrame(columns=["alt_dvol"])

    # ---- public ---------------------------------------------------------------------------
    def frames(self, spec: ContractSpec, start: datetime, end: datetime,
               sources=("metrics", "funding", "dvol")) -> tuple[dict[str, pd.DataFrame], list[str]]:
        """Only the requested sources are loaded (a funding study does not download metrics files)."""
        if not spec.positioning_source:
            raise AltDataNotConfigured(
                f"Positioning data not configured for {spec.symbol}. Funding, open interest, long/short ratios and DVOL "
                "are free for BTC and ETH only (Binance, Deribit).")
        if (end - start).days > MAX_DAYS:
            raise DataLimitExceeded(f"Positioning data is limited to {MAX_DAYS} days per request.")
        warnings: list[str] = []
        first, last = (start - timedelta(days=1)).date(), end.date()  # a day of warm-up before the window
        symbol = spec.binance_symbol
        loaders = {"metrics": lambda: self.metrics(symbol, first, last, warnings),
                   "funding": lambda: self.funding(symbol, first, last),
                   "dvol": lambda: self.dvol(spec.options_currency, first, last)}
        unknown = set(sources) - set(loaders)
        if unknown:
            raise InvalidRequest(f"Unknown positioning source(s): {sorted(unknown)}")
        if "dvol" in sources and not spec.options_currency:
            raise InvalidRequest(f"DVOL (Deribit's implied volatility index) exists for BTC and ETH only, not {spec.symbol}.")
        for name in sources:  # licensed data stays with the owner on the public site (D-091)
            require_data("deribit" if name == "dvol" else "binance")
        return {name: loaders[name]() for name in loaders if name in sources}, warnings


def attach(bars: pd.DataFrame, interval: str, frames: dict[str, pd.DataFrame]) -> pd.DataFrame:
    """Bars with alt_* columns: for each bar, the latest value public strictly before the bar's close."""
    out = bars.copy()
    if out.empty:
        for c in ALT_COLUMNS:
            out[c] = pd.Series(dtype="float64")
        return out
    closes = pd.DataFrame({"t": (out.index + interval_delta(interval)).as_unit("ns")})
    for name, frame in frames.items():
        if frame is None or frame.empty:
            for c in (frame.columns if frame is not None else []):
                out[c] = float("nan")
            continue
        right = frame.reset_index().rename(columns={frame.index.name or "index": "t"})
        right["t"] = pd.to_datetime(right["t"], utc=True).dt.as_unit("ns")
        merged = pd.merge_asof(closes, right.sort_values("t"), on="t", direction="backward",
                               allow_exact_matches=False, tolerance=MAX_AGE[name])
        for c in frame.columns:
            out[c] = merged[c].to_numpy(dtype="float64")
    for c in ALT_COLUMNS:
        if c not in out.columns:
            out[c] = float("nan")
    return out
