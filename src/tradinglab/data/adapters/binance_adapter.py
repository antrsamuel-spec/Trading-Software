"""Crypto bars (candles) from Binance USD-M perpetual futures. Free, no account.

Klines endpoint, up to 1,500 bars per request. Binance's newest bar is still
forming; the cache drops it until its time has passed (D-006). Prices are in
USDT; one unit of volume is one coin.
"""
from __future__ import annotations

from datetime import datetime, timedelta, timezone

import pandas as pd

from ..binance_http import FUTURES_API, JsonGetter, get_json
from ..errors import UnsupportedInterval
from ..schema import empty_bars, normalize_bars
from .base import BarAdapter

PAGE = 1500
KLINE_COLUMNS = ["open_time", "open", "high", "low", "close", "volume", "close_time", "quote_volume",
                 "trade_count", "taker_buy_volume", "taker_buy_quote_volume", "ignore"]


def _ms(moment: datetime) -> int:
    return int(moment.astimezone(timezone.utc).timestamp() * 1000)


class BinanceBarAdapter(BarAdapter):
    name = "binance"
    provides_continuous = True  # perpetuals never roll
    symbol_attribute = "binance_symbol"
    provisional_grace = timedelta(seconds=10)  # REST candles settle about 3 s after the close (F-071)
    INTERVALS = {"1m", "5m", "15m", "1h"}

    def __init__(self, getter: JsonGetter = get_json):
        self._get = getter

    def klines(self, symbol: str, interval: str, start: datetime, end: datetime) -> pd.DataFrame:
        """All Binance columns, including taker-buy volume (used to verify footprints)."""
        if interval not in self.INTERVALS:
            raise UnsupportedInterval(f"Binance adapter supports {', '.join(sorted(self.INTERVALS))}; got '{interval}'.")
        rows: list[list] = []
        cursor, stop = _ms(start), _ms(end) - 1
        while cursor <= stop:
            page, _ = self._get(f"{FUTURES_API}/fapi/v1/klines",
                                {"symbol": symbol, "interval": interval, "startTime": cursor,
                                 "endTime": stop, "limit": PAGE})
            if not page:
                break
            rows.extend(page)
            if len(page) < PAGE:
                break
            cursor = int(page[-1][0]) + 1
        if not rows:
            return pd.DataFrame(columns=KLINE_COLUMNS)
        frame = pd.DataFrame(rows, columns=KLINE_COLUMNS)
        for column in KLINE_COLUMNS[1:]:
            frame[column] = pd.to_numeric(frame[column])
        frame.index = pd.to_datetime(frame["open_time"], unit="ms", utc=True).dt.as_unit("ns")
        frame.index.name = "ts"
        frame = frame[~frame.index.duplicated(keep="last")].sort_index()
        return frame[(frame.index >= pd.Timestamp(start)) & (frame.index < pd.Timestamp(end))]

    def fetch_bars(self, symbol: str, interval: str, start: datetime, end: datetime) -> pd.DataFrame:
        raw = self.klines(symbol, interval, start, end)
        if raw.empty:
            return empty_bars()
        return normalize_bars(raw[["open", "high", "low", "close", "volume"]], context=f"binance {symbol} {interval}")
