"""The canonical bar format used everywhere in the project.

A bars DataFrame has a tz-aware UTC DatetimeIndex named ``ts`` holding each
bar's OPEN time, strictly increasing, with columns open/high/low/close (float64)
and volume (float64; crypto trades in fractions of a coin).
"""
from __future__ import annotations

import logging

import numpy as np
import pandas as pd

from .errors import UnsupportedInterval

log = logging.getLogger(__name__)

PRICE_COLUMNS = ["open", "high", "low", "close"]
COLUMNS = [*PRICE_COLUMNS, "volume"]

INTERVALS: dict[str, pd.Timedelta] = {
    "1m": pd.Timedelta(minutes=1),
    "3m": pd.Timedelta(minutes=3),     # built from 1m
    "5m": pd.Timedelta(minutes=5),
    "15m": pd.Timedelta(minutes=15),
    "30m": pd.Timedelta(minutes=30),   # built from 15m (data/resample.py, D-085)
    "1h": pd.Timedelta(hours=1),
    "2h": pd.Timedelta(hours=2),       # built from 1h
    "4h": pd.Timedelta(hours=4),       # built from 1h
    "6h": pd.Timedelta(hours=6),       # built from 1h
    "12h": pd.Timedelta(hours=12),     # built from 1h
    "1d": pd.Timedelta(days=1),        # built from 1h: one bar per trading day
}


def interval_delta(interval: str) -> pd.Timedelta:
    try:
        return INTERVALS[interval]
    except KeyError:
        raise UnsupportedInterval(
            f"Interval '{interval}' is not supported. Use one of: {', '.join(INTERVALS)}."
        ) from None


def empty_bars() -> pd.DataFrame:
    index = pd.DatetimeIndex([], tz="UTC", name="ts").as_unit("ns")
    frame = pd.DataFrame({c: pd.Series(dtype="float64") for c in PRICE_COLUMNS}, index=index)
    frame["volume"] = pd.Series(dtype="float64", index=index)
    return frame


def normalize_bars(raw: pd.DataFrame, context: str = "") -> pd.DataFrame:
    """Convert provider output to the canonical format.

    Rows with missing prices or impossible OHLC relationships are dropped and
    logged, not repaired: editing a provider's prices would hide data problems.
    """
    if raw is None or raw.empty:
        return empty_bars()
    if not isinstance(raw.index, pd.DatetimeIndex) or raw.index.tz is None:
        raise ValueError(f"{context}: bars must have a timezone-aware DatetimeIndex")

    frame = raw[COLUMNS].copy()
    frame.index = raw.index.tz_convert("UTC").as_unit("ns")
    frame.index.name = "ts"
    frame = frame[~frame.index.duplicated(keep="last")].sort_index()

    for column in PRICE_COLUMNS:
        frame[column] = frame[column].astype("float64")

    before = len(frame)
    frame = frame.dropna(subset=PRICE_COLUMNS)
    highest = frame[PRICE_COLUMNS].max(axis=1)
    lowest = frame[PRICE_COLUMNS].min(axis=1)
    valid = (frame["high"] >= highest - 1e-9) & (frame["low"] <= lowest + 1e-9)
    frame = frame[valid]
    if len(frame) != before:
        log.warning("%s: dropped %d invalid bar(s) of %d", context, before - len(frame), before)

    frame["volume"] = frame["volume"].fillna(0).astype("float64")
    return frame[COLUMNS]
