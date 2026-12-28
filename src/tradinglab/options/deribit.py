"""Free options chains from Deribit's public API (no account). BTC and ETH only.

Two requests per snapshot: the instrument list (strike, type, expiry, contract
size) and the book summary (open interest, mark implied volatility, underlying
price). The snapshot is cached in memory for a minute.
"""
from __future__ import annotations

import json
import time
import urllib.error
import urllib.request
from dataclasses import dataclass
from datetime import datetime, timezone
from typing import Callable

import pandas as pd

from ..data.errors import ProviderError

API = "https://www.deribit.com/api/v2/public"
CACHE_SECONDS = 60

Getter = Callable[[str], dict]


def _get(url: str) -> dict:
    request = urllib.request.Request(url, headers={"User-Agent": "market-data-client/1.0"})
    try:
        with urllib.request.urlopen(request, timeout=30) as response:
            return json.load(response)
    except urllib.error.HTTPError as exc:            # Deribit answered and refused: the connection is fine (F-123)
        try:
            said = f": {json.load(exc)['error']['message']}"
        except Exception:                            # no readable reason in the answer
            said = ""
        raise ProviderError(f"Deribit does not give this data at the moment (error {exc.code}{said}). Try again later.") from exc
    except (urllib.error.URLError, TimeoutError, OSError) as exc:
        raise ProviderError(f"Could not reach Deribit ({exc}). Check the internet connection.") from exc


@dataclass
class ChainSnapshot:
    chain: pd.DataFrame
    spot: float
    as_of: datetime


class DeribitOptions:
    name = "deribit"

    def __init__(self, getter: Getter = _get, clock: Callable[[], float] = time.time):
        self._get = getter
        self._clock = clock
        self._cache: dict[str, tuple[float, ChainSnapshot]] = {}

    def snapshot(self, currency: str) -> ChainSnapshot:
        cached = self._cache.get(currency)
        if cached and self._clock() - cached[0] < CACHE_SECONDS:
            return cached[1]
        instruments = self._get(f"{API}/get_instruments?currency={currency}&kind=option&expired=false")["result"]
        summary = self._get(f"{API}/get_book_summary_by_currency?currency={currency}&kind=option")["result"]
        if not instruments or not summary:
            raise ProviderError(f"Deribit returned no {currency} options.")
        info = pd.DataFrame(instruments)[["instrument_name", "strike", "option_type", "expiration_timestamp", "contract_size"]]
        book = pd.DataFrame(summary)[["instrument_name", "open_interest", "mark_iv", "underlying_price", "estimated_delivery_price", "creation_timestamp"]]
        chain = info.merge(book, on="instrument_name", how="inner")
        stamp_ms = int(book["creation_timestamp"].max())
        chain["years"] = (chain["expiration_timestamp"] - stamp_ms) / 1000.0 / (365.0 * 24 * 3600)
        chain["iv"] = chain["mark_iv"].astype("float64") / 100.0
        chain["type"] = chain["option_type"]
        chain["expiry"] = pd.to_datetime(chain["expiration_timestamp"], unit="ms", utc=True).dt.strftime("%Y-%m-%d")
        spot = float(chain["estimated_delivery_price"].median())  # Deribit's index: one figure, repeated on every row
        chain["basis"] = chain["underlying_price"].astype("float64") / spot  # each expiry's own future against it
        result = ChainSnapshot(chain, spot, datetime.fromtimestamp(stamp_ms / 1000, tz=timezone.utc))
        self._cache[currency] = (self._clock(), result)
        return result

    def deribit_gamma(self, instrument: str) -> tuple[float, float]:
        """Deribit's own published gamma and underlying price, used to verify ours."""
        result = self._get(f"{API}/ticker?instrument_name={instrument}")["result"]
        return float(result["greeks"]["gamma"]), float(result["underlying_price"])
