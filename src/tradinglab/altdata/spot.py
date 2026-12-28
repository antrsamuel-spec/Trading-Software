"""The spot market next to the perpetual contract (D-152): what people buy, beside what they bet on with borrowed money.

Source: Binance's public market data for its spot exchange (data-api.binance.vision). A spot candle closes at the
same moment as the contract's candle of the same start, so both are known together.
Prices and sizes are converted to the contract's units (1000PEPE is a thousand PEPE).
"""
from __future__ import annotations

import json
import re
import urllib.error
import urllib.parse
import urllib.request

import pandas as pd

from ..data.binance_http import USER_AGENT
from ..data.errors import DataLimitExceeded, InvalidRequest, ProviderError

API = "https://data-api.binance.vision/api/v3/klines"
LIST = "https://data-api.binance.vision/api/v3/ticker/price"      # every spot market there is
MAX_PAGES = 45                      # of 1,000 candles each
NO_SPOT = "Binance has no spot market for this contract (shares, funds, metals and some coins trade only as contracts)."
_SCALED = re.compile(r"(1000000|1000|1M)(.+?USDT)")


def spot_symbol(contract: str) -> tuple[str, float]:
    """The spot name of a contract and how many coins one unit of the contract's price stands for."""
    found = _SCALED.fullmatch(contract)
    if not found:
        return contract, 1.0
    return found[2], 1_000_000.0 if found[1] in ("1000000", "1M") else 1000.0


def _get(url: str) -> list:
    try:
        with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": USER_AGENT}), timeout=30) as response:
            return json.load(response)
    except urllib.error.HTTPError as exc:
        if exc.code == 400:
            raise InvalidRequest(NO_SPOT) from exc
        raise ProviderError(f"Binance's spot data answered with an error ({exc.code}).") from exc
    except (urllib.error.URLError, TimeoutError, OSError, ValueError) as exc:
        raise ProviderError(f"Binance's spot data could not be reached ({exc}).") from exc


def _unlisted(symbol: str, getter) -> bool:
    """True only when the list of spot markets could be read and the symbol is not on it. A web page cannot read
    Binance's answer for an unknown symbol (it comes without the permission header), so the browser's engine sees
    only a failed request (F-119)."""
    try:
        return symbol not in {r["symbol"] for r in getter(LIST)}
    except (ProviderError, InvalidRequest, KeyError, TypeError):
        return False


def load(contract: str, interval: str, start: pd.Timestamp, end: pd.Timestamp, getter=_get) -> pd.DataFrame:
    """Spot candles from `start` up to `end`: close, volume and taker buy volume, in the contract's units."""
    symbol, factor = spot_symbol(contract)
    cursor, stop, rows = int(start.timestamp() * 1000), int(end.timestamp() * 1000), []
    for _ in range(MAX_PAGES):
        query = urllib.parse.urlencode({"symbol": symbol, "interval": interval, "startTime": cursor, "endTime": stop - 1, "limit": 1000})
        try:
            page = getter(f"{API}?{query}")
        except ProviderError as exc:
            if not rows and _unlisted(symbol, getter):
                raise InvalidRequest(NO_SPOT) from exc
            raise
        rows += page
        if len(page) < 1000:
            break
        cursor = int(page[-1][0]) + 1
    else:
        raise DataLimitExceeded(f"Spot candles are limited to {MAX_PAGES},000 per test. Use longer candles or a shorter time.")
    index = pd.to_datetime([int(r[0]) for r in rows], unit="ms", utc=True).as_unit("ns")
    return pd.DataFrame({"close": [float(r[4]) * factor for r in rows], "volume": [float(r[5]) / factor for r in rows],
                         "buy": [float(r[9]) / factor for r in rows]}, index=index, dtype="float64")
