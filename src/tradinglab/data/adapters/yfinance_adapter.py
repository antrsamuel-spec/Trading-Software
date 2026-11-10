"""Yahoo Finance bars through the unofficial yfinance library.

Limits measured live on 2026-11-09 against ES=F with yfinance 1.8.0. Exceeding
them returns an EMPTY frame rather than an error, so they are enforced here:

  1m       about 30 days back, at most 8 days per request (9 days came back empty)
  5m, 15m  about 60 days back (59 worked, 61 came back empty)
  1h       about 730 days back (729 worked, 735 came back empty)

Yahoo's symbols such as ES=F are its own continuous front-month series. Its roll
dates are not published, and the prices are NOT back-adjusted.
"""
from __future__ import annotations

from datetime import datetime, timedelta, timezone
from typing import Callable

import pandas as pd

from ..errors import DataLimitExceeded, ProviderError, UnsupportedInterval
from ..schema import empty_bars, normalize_bars
from .base import BarAdapter

Downloader = Callable[..., pd.DataFrame]


class YFinanceAdapter(BarAdapter):
    name = "yfinance"
    provides_continuous = True
    # Live probe: the last row had volume 0 and a close that changed between
    # calls, while its bar time was already about 8 minutes in the past.
    provisional_grace = timedelta(minutes=20)

    MAX_AGE = {
        "1m": timedelta(days=29),
        "5m": timedelta(days=59),
        "15m": timedelta(days=59),
        "1h": timedelta(days=729),
    }
    MAX_SPAN = {"1m": timedelta(days=7)}

    def __init__(self, downloader: Downloader | None = None,
                 clock: Callable[[], datetime] | None = None):
        self._downloader = downloader
        self._clock = clock or (lambda: datetime.now(timezone.utc))

    def _download(self, **kwargs) -> pd.DataFrame:
        if self._downloader is None:
            import yfinance

            self._downloader = yfinance.download
        return self._downloader(**kwargs)

    def earliest_available(self, interval: str, now: datetime) -> datetime:
        self._check_interval(interval)
        return now - self.MAX_AGE[interval]

    def _check_interval(self, interval: str) -> None:
        if interval not in self.MAX_AGE:
            raise UnsupportedInterval(
                f"yfinance adapter supports {', '.join(self.MAX_AGE)}; got '{interval}'."
            )

    def fetch_bars(self, symbol: str, interval: str, start: datetime, end: datetime) -> pd.DataFrame:
        self._check_interval(interval)
        earliest = self.earliest_available(interval, self._clock())
        # One minute of slack: the caller computed its clamp a moment earlier.
        if start < earliest - timedelta(minutes=1):
            raise DataLimitExceeded(
                f"yfinance serves {interval} bars only for the last "
                f"{self.MAX_AGE[interval].days} days; requested start was "
                f"{start.isoformat()}. Narrow the range, use a longer interval, or "
                "configure Databento for deeper history."
            )

        span = self.MAX_SPAN.get(interval)
        chunks: list[pd.DataFrame] = []
        cursor = start
        while cursor < end:
            chunk_end = min(cursor + span, end) if span else end
            frame = self._fetch_one(symbol, interval, cursor, chunk_end)
            full_length_chunk = span is not None and chunk_end - cursor >= span
            if frame.empty and full_length_chunk:
                # A whole week can't be empty for these markets, so treat it as a
                # failed request. Otherwise the cache would record the gap as real.
                raise ProviderError(
                    f"yfinance returned no {interval} bars for {symbol} from "
                    f"{cursor.isoformat()} to {chunk_end.isoformat()}. Try again later."
                )
            chunks.append(frame)
            cursor = chunk_end

        non_empty = [frame for frame in chunks if not frame.empty]
        if not non_empty:
            return empty_bars()
        combined = pd.concat(non_empty)
        return combined[~combined.index.duplicated(keep="last")].sort_index()

    def _ticker(self, symbol: str) -> str:
        return symbol

    def _fetch_one(self, symbol: str, interval: str, start: datetime, end: datetime) -> pd.DataFrame:
        symbol = self._ticker(symbol)
        try:
            raw = self._download(
                tickers=symbol, interval=interval, start=start, end=end,
                auto_adjust=False, progress=False, threads=False, multi_level_index=False,
            )
        except Exception as exc:  # yfinance raises many types; all mean "provider failed"
            raise ProviderError(f"yfinance request for {symbol} failed: {exc}") from exc
        if raw is None or raw.empty:
            return empty_bars()
        if isinstance(raw.columns, pd.MultiIndex):
            raw = raw.droplevel(1, axis=1)
        renamed = raw.rename(columns=str.lower)
        bars = normalize_bars(renamed, context=f"yfinance {symbol} {interval}")
        return bars[(bars.index >= pd.Timestamp(start)) & (bars.index < pd.Timestamp(end))]


class YFinanceContractAdapter(YFinanceAdapter):
    """Single contracts from Yahoo (ESZ26 -> ESZ26.CME); the platform back-adjusts them.

    Yahoo deletes contracts soon after expiry (ESU26 returned "Quote not found"
    on 2026-11-09), so history before the oldest live contract only exists if
    it was cached while that contract was still listed.
    """

    name = "yfinance-contracts"
    provides_continuous = False

    def __init__(self, suffixes: dict[str, str], downloader: Downloader | None = None,
                 clock: Callable[[], datetime] | None = None):
        super().__init__(downloader=downloader, clock=clock)
        self._suffixes = suffixes  # root symbol -> Yahoo suffix, e.g. {"ES": ".CME"}

    def _ticker(self, symbol: str) -> str:
        from ..rolls import parse_contract_code

        root = parse_contract_code(symbol).root
        return f"{symbol}{self._suffixes[root]}"

    def fetch_bars(self, symbol: str, interval: str, start: datetime, end: datetime) -> pd.DataFrame:
        # An expired contract is simply empty, so a fully empty week is not an error here.
        try:
            return super().fetch_bars(symbol, interval, start, end)
        except ProviderError as exc:
            if "returned no" in str(exc):
                return empty_bars()
            raise
