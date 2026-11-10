"""CME historical OHLCV bars from Databento (dataset GLBX.MDP3).

Optional: the application runs without the key or the package. Databento charges
per request, so a cost check runs before every download.

Serves individual contracts by project code (ESZ26). The platform builds the
continuous series itself. NOT yet exercised against the live API; see DECISIONS.md.
"""
from __future__ import annotations

import os
from datetime import datetime
from typing import Any

import pandas as pd

from ..errors import CostLimitExceeded, DataError, DependencyMissing, MissingApiKey, ProviderError, UnsupportedInterval
from ..rolls import parse_contract_code
from ..schema import COLUMNS, empty_bars, interval_delta, normalize_bars
from .base import BarAdapter

API_KEY_ENV = "DATABENTO_API_KEY"
MAX_COST_ENV = "DATABENTO_MAX_COST_USD"
DEFAULT_MAX_COST_USD = 1.00
DATASET = "GLBX.MDP3"

# Databento has no native 5m or 15m schema; those are built from 1m bars.
_SCHEMA_FOR = {"1m": "ohlcv-1m", "5m": "ohlcv-1m", "15m": "ohlcv-1m", "1h": "ohlcv-1h"}
_RESAMPLE_RULE = {"5m": "5min", "15m": "15min"}


class DatabentoAdapter(BarAdapter):
    name = "databento"
    provides_continuous = False

    def __init__(self, client: Any | None = None, max_cost_usd: float | None = None):
        self._client = client
        if max_cost_usd is None:
            max_cost_usd = float(os.environ.get(MAX_COST_ENV, DEFAULT_MAX_COST_USD))
        self._max_cost_usd = max_cost_usd

    def ensure_ready(self) -> None:
        if self._client is not None:
            return
        if not os.environ.get(API_KEY_ENV):
            raise MissingApiKey(
                f"Databento is not configured: the {API_KEY_ENV} environment variable is "
                "not set. Set it and restart, or use the yfinance source."
            )
        try:
            import databento  # noqa: F401
        except ImportError:
            raise DependencyMissing(
                "The 'databento' package is not installed. Restart with `python run.py`, "
                f"which installs it when {API_KEY_ENV} is set."
            ) from None

    def _get_client(self) -> Any:
        self.ensure_ready()
        if self._client is None:
            import databento

            self._client = databento.Historical(os.environ[API_KEY_ENV])
        return self._client

    def _available_end(self, client: Any, schema: str) -> pd.Timestamp:
        info = client.metadata.get_dataset_range(dataset=DATASET)
        end = info.get("schema", {}).get(schema, {}).get("end") or info["end"]
        return pd.Timestamp(end).tz_convert("UTC")

    def fetch_bars(self, symbol: str, interval: str, start: datetime, end: datetime) -> pd.DataFrame:
        if interval not in _SCHEMA_FOR:
            raise UnsupportedInterval(
                f"Databento adapter supports {', '.join(_SCHEMA_FOR)}; got '{interval}'."
            )
        schema = _SCHEMA_FOR[interval]
        raw_symbol = parse_contract_code(symbol).databento_symbol
        client = self._get_client()
        try:
            clamped_end = min(pd.Timestamp(end), self._available_end(client, schema))
            if pd.Timestamp(start) >= clamped_end:
                return empty_bars()
            request = dict(dataset=DATASET, start=pd.Timestamp(start), end=clamped_end,
                           symbols=[raw_symbol], schema=schema, stype_in="raw_symbol")
            cost = float(client.metadata.get_cost(**request))
            if cost > self._max_cost_usd:
                raise CostLimitExceeded(
                    f"This Databento request would cost about ${cost:.2f}, above the "
                    f"${self._max_cost_usd:.2f} limit. Narrow the range, or raise {MAX_COST_ENV}."
                )
            raw = client.timeseries.get_range(**request).to_df()
        except DataError:
            raise
        except Exception as exc:  # the client raises several unrelated types
            raise ProviderError(f"Databento request for {raw_symbol} failed: {exc}") from exc

        bars = normalize_bars(raw[COLUMNS] if not raw.empty else raw, context=f"databento {raw_symbol}")
        if interval in _RESAMPLE_RULE:
            bars = self._resample(bars, interval, clamped_end)
        return bars[(bars.index >= pd.Timestamp(start)) & (bars.index < clamped_end)]

    @staticmethod
    def _resample(bars: pd.DataFrame, interval: str, data_end: pd.Timestamp) -> pd.DataFrame:
        if bars.empty:
            return bars
        out = bars.resample(_RESAMPLE_RULE[interval], label="left", closed="left").agg(
            {"open": "first", "high": "max", "low": "min", "close": "last", "volume": "sum"}
        ).dropna(subset=["open"])
        out["volume"] = out["volume"].astype("float64")
        # A bucket reaching past the provider's data end is only partly built.
        return out[out.index + interval_delta(interval) <= data_end]
