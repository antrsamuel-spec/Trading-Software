"""CME session logic. Boundaries are defined in exchange-local time.

See Notes/Reference/Sessions.md. For CME equity index futures (US/Central):

  * Trading day D runs from 17:00 on the previous calendar day to 16:00 on D.
  * Sunday 17:00 opens Monday's trading day; Friday 16:00 closes the week.
  * 16:00-17:00 Monday-Thursday is the daily maintenance halt.
  * RTH (regular hours) is 08:30-15:00; every other open minute is ETH (overnight).
  * A bar is classified by its OPEN time only.

Holidays come from config/holidays.toml (see Notes/Reference/Holiday Calendar.md):
  * "closed": trading day D does not exist, so the evening before stays shut too.
  * early close T: trading day D stops at T instead of 16:00.
  * trade_date X: CME books trading day D's trades to X (e.g. Thanksgiving to Friday).
"""
from __future__ import annotations

from datetime import date, datetime, time, timedelta, timezone

import numpy as np
import pandas as pd

from .contracts import SessionSpec
from .home_hours import OPEN, home_times

_MONDAY, _THURSDAY, _FRIDAY, _SUNDAY = 0, 3, 4, 6
_EVENING_OPEN_WEEKDAYS = [_SUNDAY, 0, 1, 2, _THURSDAY]
_DAY_OPEN_WEEKDAYS = [_MONDAY, 1, 2, 3, _FRIDAY]


def _minutes(value: time) -> int:
    return value.hour * 60 + value.minute


def _require_utc(ts: datetime) -> datetime:
    if ts.tzinfo is None:
        raise ValueError("timestamps must be timezone-aware")
    return ts.astimezone(timezone.utc)


def close_time(day: date, spec: SessionSpec) -> time | None:
    """When trading day ``day`` ends, or None if it does not exist (weekend or holiday)."""
    if day.weekday() not in _DAY_OPEN_WEEKDAYS:
        return None
    holiday = spec.holidays.get(day)
    return spec.close if holiday is None else holiday.close


def _session_day(local: datetime, spec: SessionSpec) -> date | None:
    """The trading day whose session contains ``local``, ignoring holidays."""
    now = local.time()
    if now >= spec.open:
        return local.date() + timedelta(days=1) if local.weekday() in _EVENING_OPEN_WEEKDAYS else None
    if now < spec.close:
        return local.date() if local.weekday() in _DAY_OPEN_WEEKDAYS else None
    return None


def is_market_open(ts: datetime, spec: SessionSpec) -> bool:
    if spec.always_open:
        _require_utc(ts)
        return True
    local = _require_utc(ts).astimezone(spec.tz)
    day = _session_day(local, spec)
    if day is None:
        return False
    ends = close_time(day, spec)
    if ends is None:
        return False
    return not (local.date() == day and local.time() >= ends)


def trading_day(ts: datetime, spec: SessionSpec) -> date | None:
    """CME's trade date for ``ts``, or None if the market is closed then.

    For 24/7 markets: the calendar day in the session's time zone (UTC for crypto).
    """
    if spec.always_open:
        return _require_utc(ts).astimezone(spec.tz).date()
    if not is_market_open(ts, spec):
        return None
    day = _session_day(_require_utc(ts).astimezone(spec.tz), spec)
    holiday = spec.holidays.get(day)
    return holiday.trade_date if holiday is not None and holiday.trade_date else day


def session_open_utc(day: date, spec: SessionSpec) -> datetime:
    """The instant trading day ``day`` normally opens. Monday's open falls on Sunday.

    24/7 markets: the trading day is the calendar day in ``spec.timezone`` (UTC for crypto), so it opens
    on ``day`` itself. Using the evening before, as for CME, stamped every crypto daily bar a day early
    and made the forming day look complete (F-068).
    """
    if spec.always_open:
        return datetime.combine(day, spec.open, tzinfo=spec.tz).astimezone(timezone.utc)
    previous = day - timedelta(days=1)
    return datetime.combine(previous, spec.open, tzinfo=spec.tz).astimezone(timezone.utc)


def last_market_moment(now: datetime, spec: SessionSpec) -> datetime:
    """``now`` if the market is open, otherwise the instant it most recently closed.

    Freshness is measured against this, so a Friday close is not "stale" on Sunday.
    """
    now = _require_utc(now)
    if is_market_open(now, spec):
        return now
    local_date = now.astimezone(spec.tz).date()
    for back in range(0, 15):
        day = local_date - timedelta(days=back)
        ends = close_time(day, spec)
        if ends is None:
            continue
        close = datetime.combine(day, ends, tzinfo=spec.tz).astimezone(timezone.utc)
        if close <= now:
            return close
    raise AssertionError("a trading-day close always exists within fifteen days")


def classify_bars(index: pd.DatetimeIndex, spec: SessionSpec) -> pd.DataFrame:
    """Return session ('rth', 'eth', 'closed', or 'continuous' for 24/7 markets) and trade date.

    A 24/7 contract on a stock or a metal is 'rth' while the market it follows is open and 'eth' while it is not
    (D-145). It can be traded all the time, so it is never 'closed', and its trading day stays the UTC day.
    """
    local = index.tz_convert(spec.timezone)
    if spec.always_open:
        days = pd.Series(np.asarray(local.tz_localize(None).normalize(), dtype="datetime64[ns]"), index=index)
        session = np.full(len(index), "continuous") if spec.home is None else np.where(home_times(index, spec.home).state == OPEN, "rth", "eth")
        return pd.DataFrame({"session": session, "trading_day": days}, index=index)
    minutes = np.asarray(local.hour) * 60 + np.asarray(local.minute)
    weekday = np.asarray(local.day_of_week)

    evening = minutes >= _minutes(spec.open)
    daytime = minutes < _minutes(spec.close)
    open_evening = evening & np.isin(weekday, _EVENING_OPEN_WEEKDAYS)
    open_daytime = daytime & np.isin(weekday, _DAY_OPEN_WEEKDAYS)
    is_open = open_evening | open_daytime
    is_rth = open_daytime & (minutes >= _minutes(spec.rth_open)) & (minutes < _minutes(spec.rth_close))

    calendar_day = local.tz_localize(None).normalize()
    session_day = np.asarray(calendar_day + pd.to_timedelta(evening.astype(int), unit="D"), dtype="datetime64[ns]")
    trade_day = session_day.copy()
    local_day = np.asarray(calendar_day, dtype="datetime64[ns]")

    if len(index) and spec.holidays:
        first, last = local_day.min(), local_day.max() + np.timedelta64(1, "D")
        for day, holiday in spec.holidays.items():
            stamp = np.datetime64(day.isoformat(), "ns")
            if stamp < first or stamp > last:
                continue
            in_day = is_open & (session_day == stamp)
            if holiday.close is None:
                is_open = is_open & ~in_day
                continue
            late = in_day & (local_day == stamp) & (minutes >= _minutes(holiday.close))
            is_open = is_open & ~late
            if holiday.trade_date is not None:
                trade_day[in_day & ~late] = np.datetime64(holiday.trade_date.isoformat(), "ns")

    is_rth = is_rth & is_open
    session = np.where(is_rth, "rth", np.where(is_open, "eth", "closed"))
    trading_days = pd.Series(trade_day, index=index).where(is_open)
    return pd.DataFrame({"session": session, "trading_day": trading_days}, index=index)
