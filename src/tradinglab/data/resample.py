"""Longer timeframes built from shorter provider bars (D-085).

  30m  from 15m bars
  2h   from 1h bars
  4h   from 1h bars
  1w, 1M from 1h bars: Monday to Sunday, and calendar months, of trading days
  typed (7m, 90m, 8h) from the largest of 1m, 5m, 15m, 1h that fits a whole number of times
  1d   from 1h bars: one bar per TRADING DAY (CME trade date, 17:00-16:00 Chicago;
       UTC day for 24/7 crypto), stamped at the session open like every bar
       (a CME daily bar for Tuesday is stamped Monday 17:00 Chicago).

Multi-hour bars are aligned to the session open, as on most charting platforms:
CME 2h bars run 17:00-19:00, 19:00-21:00 ... Chicago time; crypto bars from
00:00 UTC. Alignment is computed in the exchange's time zone, so it survives
daylight-saving changes (they happen while CME is closed).

A bar is complete once the market has had no further chance to trade inside it:
the last market moment before the bar's end lies at or before the end of the
data. The newest, still-forming bar is returned separately and only for display.
"""
from __future__ import annotations

from datetime import datetime

import numpy as np
import pandas as pd

from ..contracts import SessionSpec
from ..sessions import classify_bars, last_market_moment, session_open_utc
from .schema import COLUMNS, interval_delta

DERIVED = {"3m": "1m", "30m": "15m", "2h": "1h", "4h": "1h", "6h": "1h", "12h": "1h", "1d": "1h", "1w": "1h", "1M": "1h"}
BY_DATE = ("1d", "1w", "1M")   # bars made of whole trading days
_STORED = (("1h", 60), ("15m", 15), ("5m", 5), ("1m", 1))


def base_of(interval: str) -> str | None:
    """The stored interval a bar of this length is built from; None if providers give it directly."""
    if interval in DERIVED:
        return DERIVED[interval]
    if interval in dict(_STORED):
        return None
    minutes = int(interval_delta(interval).total_seconds() // 60)
    return next(name for name, size in _STORED if minutes % size == 0)


def is_derived(interval: str) -> bool:
    return base_of(interval) is not None


def _first_day(day: pd.Timestamp, interval: str) -> pd.Timestamp:
    if interval == "1w":
        return day - pd.Timedelta(days=day.weekday())
    return day.replace(day=1) if interval == "1M" else day


def bucket_starts(index: pd.DatetimeIndex, interval: str, session: SessionSpec) -> pd.DatetimeIndex:
    """The start of the derived bar each timestamp belongs to (NaT for closed-session times in 1d, 1w, 1M)."""
    if len(index) == 0:
        return pd.DatetimeIndex([], tz="UTC").as_unit("ns")
    if interval in BY_DATE:
        days = classify_bars(index, session)["trading_day"]
        opens = {d: pd.Timestamp(session_open_utc(_first_day(pd.Timestamp(d), interval).date(), session))
                 for d in days.dropna().unique()}
        return pd.DatetimeIndex([opens.get(d, pd.NaT) if pd.notna(d) else pd.NaT for d in days], tz="UTC").as_unit("ns")
    step = int(interval_delta(interval).total_seconds() // 60)
    local = index.tz_convert(session.tz)
    minutes = np.asarray(local.hour * 60 + local.minute)
    since_open = (minutes - (session.open.hour * 60 + session.open.minute)) % 1440
    offset = pd.to_timedelta(since_open % step, unit="min")
    return (index.floor("min") - offset).as_unit("ns")


def aggregate(bars: pd.DataFrame, interval: str, session: SessionSpec) -> pd.DataFrame:
    """Combine base bars into derived bars (no completeness check)."""
    if bars.empty:
        return bars
    starts = bucket_starts(bars.index, interval, session)
    keep = ~starts.isna()
    grouped = bars[keep].groupby(starts[keep])
    out = grouped.agg(open=("open", "first"), high=("high", "max"), low=("low", "min"),
                      close=("close", "last"), volume=("volume", "sum"))
    out.index = pd.DatetimeIndex(out.index).as_unit("ns")
    out.index.name = "ts"
    return out[COLUMNS]


def nominal_end(start: pd.Timestamp, interval: str, session: SessionSpec) -> pd.Timestamp:
    if interval in BY_DATE:
        day = classify_bars(pd.DatetimeIndex([start]), session)["trading_day"].iloc[0]
        if pd.isna(day):
            return start + interval_delta(interval)
        first = _first_day(pd.Timestamp(day), interval)
        if interval == "1M":
            return pd.Timestamp(session_open_utc((first + pd.offsets.MonthBegin(1)).date(), session))
        return pd.Timestamp(session_open_utc(first.date(), session)) + interval_delta(interval)
    return start + interval_delta(interval)


def split_complete(derived: pd.DataFrame, interval: str, session: SessionSpec,
                   data_end: datetime) -> tuple[pd.DataFrame, pd.DataFrame]:
    """(complete bars, still-forming bars). Only the newest bar can be still forming."""
    if derived.empty:
        return derived, derived
    last = derived.index[-1]
    end = nominal_end(last, interval, session)
    # Just before the end: at a session's reopening moment (17:00 CME) the market counts as open,
    # which would make an afternoon bar look unfinished all weekend.
    just_before = (end - pd.Timedelta(microseconds=1)).to_pydatetime()
    if last_market_moment(just_before, session) <= pd.Timestamp(data_end).to_pydatetime():
        return derived, derived.iloc[0:0]
    return derived.iloc[:-1], derived.iloc[-1:]
