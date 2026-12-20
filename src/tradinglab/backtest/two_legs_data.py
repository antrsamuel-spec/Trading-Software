"""Data for the two-leg backtest (D-136): hourly candles of the spot market, the perpetual and its mark price, and funding.

Spot candles come from Binance's public archive (data.binance.vision, every file checked against its published
SHA-256), the rest from the futures endpoints. Loaded in short steps like the ranking data.
"""
from __future__ import annotations

import io
import time
from datetime import datetime, timedelta, timezone
from typing import Callable

import pandas as pd

from ..altdata.sources import verified_csv
from ..data import binance_http
from ..data.binance_http import DATA_ARCHIVE, FUTURES_API, get_bytes
from ..data.errors import InvalidRequest, ProviderError
from ..data.history import HistoryStore, Span, utc
from ..legal import require_data
from .ranking_data import RankingData

DAY, HOUR = pd.Timedelta(days=1), pd.Timedelta(hours=1)
PAGE = 1000
ARCHIVE_START = pd.Timestamp("2020-01-01", tz="UTC")
NOT_OUT_YET = 1800.0        # seconds before asking again for a file that is not published


def spot_frame(raw: bytes) -> pd.DataFrame:
    """Spot candle file: no header, times in milliseconds until 2024 and in microseconds since 2025."""
    table = pd.read_csv(io.BytesIO(raw), header=None, usecols=[0, 1, 2, 3, 4])
    if not str(table.iloc[0, 0]).isdigit():
        table = table.iloc[1:]
    stamp = table[0].astype("int64")
    stamp = stamp.where(stamp < 10 ** 14, stamp // 1000)
    index = pd.DatetimeIndex(pd.to_datetime(stamp, unit="ms", utc=True)).as_unit("ns")
    return pd.DataFrame({"open": table[1].astype(float).to_numpy(), "high": table[2].astype(float).to_numpy(),
                         "close": table[4].astype(float).to_numpy()}, index=index)


class TwoLegData:
    def __init__(self, store: HistoryStore, ranking: RankingData, getter=None, bytes_getter=get_bytes,
                 clock: Callable[[], datetime] = lambda: datetime.now(timezone.utc), timer: Callable[[], float] = time.monotonic):
        self.store, self.ranking, self._bytes, self.clock, self._timer = store, ranking, bytes_getter, clock, timer
        self._get = getter or ranking._get
        self._not_out: dict[tuple[str, str], float] = {}

    # ---- spot archive ---------------------------------------------------------------------
    def _files(self, symbol: str, start: pd.Timestamp, end: pd.Timestamp) -> list[tuple[str, str, Span]]:
        """Archive files for [start, end): whole months, and single days where the month's file is not out yet."""
        out, at = [], start.floor("D")
        this_month = utc(self.clock()).floor("D").replace(day=1)
        while at < end:
            first = at.replace(day=1)
            after = (first + DAY * 32).replace(day=1)
            if after <= this_month and not self._waiting(symbol, f"{first:%Y-%m}"):
                out.append(("monthly", f"{first:%Y-%m}", (first, after)))
                at = after
            else:
                out.append(("daily", f"{at:%Y-%m-%d}", (at, at + DAY)))
                at += DAY
        return out

    def _published(self, symbol: str, kind: str, part: str) -> bytes | None:
        name = f"{symbol}-1h-{part}.zip"
        raw = verified_csv(self._bytes, f"{DATA_ARCHIVE}/data/spot/{kind}/klines/{symbol}/1h/{name}", name)
        if raw is None:
            self._not_out[(symbol, part)] = self._timer()
        return raw

    def _spot(self, symbol: str, kind: str, part: str, span: Span) -> None:
        raw, today = self._published(symbol, kind, part), utc(self.clock()).floor("D")
        if raw is not None:
            self.store.add("spot1h", symbol, spot_frame(raw), span)
        elif (today - span[1]) >= DAY * (7 if kind == "monthly" else 3):
            self.store.add("spot1h", symbol, pd.DataFrame(), span)   # no such market at that time

    # ---- futures --------------------------------------------------------------------------
    def _hours(self, kind: str, symbol: str, start: pd.Timestamp, end: pd.Timestamp) -> None:
        path = "/fapi/v1/klines" if kind == "perp1h" else "/fapi/v1/markPriceKlines"
        page, _ = self._get(f"{FUTURES_API}{path}", {"symbol": symbol, "interval": "1h", "startTime": int(start.timestamp() * 1000),
                                                    "endTime": int(end.timestamp() * 1000) - 1, "limit": PAGE})
        index = pd.to_datetime([int(r[0]) for r in page], unit="ms", utc=True).as_unit("ns")
        frame = pd.DataFrame({"open": [float(r[1]) for r in page], "high": [float(r[2]) for r in page],
                              "close": [float(r[4]) for r in page]}, index=index)
        reached = end if len(page) < PAGE else utc(index[-1]) + HOUR
        self.store.add(kind, symbol, frame, (start, reached))

    # ---- steps ----------------------------------------------------------------------------
    def plan(self, lookback: int, days: int) -> tuple[pd.Timestamp, pd.Timestamp, pd.Timestamp]:
        """(first funding needed, start, end): whole UTC days, the end is the newest day the archive can have."""
        end = utc(self.clock() - timedelta(hours=1)).floor("D")
        start = max(end - DAY * days, ARCHIVE_START)
        return start - DAY * lookback, start, end

    def step(self, symbol: str, lookback: int, days: int, budget: float = 1.5) -> dict:
        require_data("binance")
        began, loaded = self._timer(), 0
        early, start, end = self.plan(lookback, days)

        def pause() -> float | None:
            if binance_http.paused():
                return 15.0
            return 0.0 if loaded and self._timer() - began > budget else None

        while True:
            files = self._files(symbol, start, end)
            todo = [f for f in files if self.store.missing("spot1h", symbol, max(f[2][0], start), min(f[2][1], end)) and not self._waiting(symbol, f[1])]
            if not todo:
                break
            if (wait := pause()) is not None:
                return {"stage": "spot", "done": len(files) - len(todo), "total": len(files), "wait": wait, "ready": False}
            self._spot(symbol, *todo[0])
            loaded += 1
        if self.store.read("spot1h", symbol).frame.empty:
            raise InvalidRequest(f"Binance has no spot market for {symbol} in this period, so the trade cannot be hedged there. "
                                 "Choose another coin, for example BTC, ETH or SOL.")
        for kind in ("perp1h", "mark1h"):
            while gaps := self.store.missing(kind, symbol, start, end):
                if (wait := pause()) is not None:
                    total = int((end - start) / HOUR) * 2
                    left = sum((b - a) / HOUR for k in ("perp1h", "mark1h") for a, b in self.store.missing(k, symbol, start, end))
                    return {"stage": "hours", "done": total - int(left), "total": total, "wait": wait, "ready": False}
                self._hours(kind, symbol, *gaps[0])
                loaded += 1
        while gaps := self.store.missing("funding", symbol, early, end):
            wait = pause()
            if wait is None and (limit := self.ranking._wait()) > 0:
                wait = limit
            if wait is not None:
                total = int((end - early) / DAY)
                left = sum((b - a) / DAY for a, b in gaps)
                return {"stage": "funding", "done": total - int(left), "total": total, "wait": wait, "ready": False}
            self.ranking._funding(symbol, *gaps[0])
            loaded += 1
        return {"stage": "funding", "done": 1, "total": 1, "wait": 0.0, "ready": True}

    def _waiting(self, symbol: str, part: str) -> bool:
        """A file that was asked for a moment ago and is not published yet."""
        asked = self._not_out.get((symbol, part))
        return asked is not None and self._timer() - asked < NOT_OUT_YET

    def load(self, symbol: str, lookback: int, days: int):
        early, start, end = self.plan(lookback, days)
        spot = self.store.read("spot1h", symbol).frame
        if spot.empty or any(self.store.missing(k, symbol, start, end) for k in ("perp1h", "mark1h")) or self.store.missing("funding", symbol, early, end):
            raise ProviderError("The data for this test is not complete yet. Press Run again to load the rest.")
        perp, mark = (self.store.read(k, symbol).frame for k in ("perp1h", "mark1h"))
        if perp.empty or mark.empty:
            raise InvalidRequest(f"The perpetual of {symbol} did not trade in this period.")
        inside = spot[(spot.index >= start) & (spot.index < end)]
        if inside.empty:
            raise InvalidRequest(f"Binance has no spot candles for {symbol} in this period.")
        # From the first whole day with both markets to the last day with a spot file.
        first = max(start, inside.index[0], perp.index[perp.index >= start][0], mark.index[mark.index >= start][0]).ceil("D")
        last = min(end, (inside.index[-1] + HOUR).floor("D"))
        rates = self.store.read("funding", symbol).frame
        rates = rates["rate"][(rates.index >= early) & (rates.index < last)] if len(rates) else pd.Series(dtype="float64", index=pd.DatetimeIndex([], tz="UTC"))
        return spot, perp, mark, rates, first, last
