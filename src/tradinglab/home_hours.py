"""When the exchange behind a contract is open (D-145).

Contracts on stocks, metals, energy and currencies trade on Binance around the clock, but the market they follow
does not. This module knows the hours of those "home" markets from config/home_hours.toml: open, before the
opening, after the close, at night, at the midday break, or closed (weekend, holiday).

The bars of such a contract are labelled with it (sessions.classify_bars): "rth" while the home market is open,
"eth" while it is not. The Builder's "Home exchange" measures use it too; for coins they mean the New York stock
exchange, whose hours matter for coins as well.
"""
from __future__ import annotations

import tomllib
from dataclasses import dataclass, field
from datetime import date, time
from functools import lru_cache
from pathlib import Path

import numpy as np
import pandas as pd

from .settings import CONFIG_DIR

CLOSED, NIGHT, PRE, OPEN, BREAK, AFTER = range(6)
STATES = ("closed", "night", "pre", "open", "break", "after")
_DAY = np.timedelta64(1, "D")


def _time(text: str) -> time:
    hour, minute = text.split(":")
    return time(int(hour), int(minute))


def _minutes(value: time) -> int:
    return value.hour * 60 + value.minute


@dataclass(frozen=True)
class HomeMarket:
    """The market a contract follows. Times are local to ``timezone``.

    With ``day_start`` the market trades around the clock in days that begin the evening before (metals, oil,
    currencies); otherwise it opens and closes on the same day, with an optional midday break.
    """
    id: str
    label: str
    city: str
    timezone: str
    open: time
    close: time
    break_start: time | None = None
    break_end: time | None = None
    pre: time | None = None            # trading before the opening starts here
    after: time | None = None          # trading after the close ends here
    night: time | None = None          # night trading of the next day starts here, the evening before
    day_start: time | None = None      # around the clock: a day begins at this time the evening before
    covers_from: date | None = None
    covers_to: date | None = None
    closed: frozenset[date] = frozenset()
    early: dict[date, time] = field(default_factory=dict, hash=False, compare=False)

    def is_session_day(self, day: date) -> bool:
        return day.weekday() < 5 and day not in self.closed

    def to_dict(self) -> dict:
        text = lambda t: None if t is None else t.strftime("%H:%M")  # noqa: E731
        return {"id": self.id, "label": self.label, "city": self.city, "timezone": self.timezone, "open": text(self.open), "close": text(self.close),
                "break_start": text(self.break_start), "break_end": text(self.break_end), "pre": text(self.pre), "after": text(self.after),
                "night": text(self.night), "day_start": text(self.day_start),
                "covers_to": self.covers_to.isoformat() if self.covers_to else None,
                "closed": sorted(d.isoformat() for d in self.closed), "early": {d.isoformat(): text(t) for d, t in sorted(self.early.items())}}


def load_home_markets(path: Path = CONFIG_DIR / "home_hours.toml") -> dict[str, HomeMarket]:
    with path.open("rb") as handle:
        raw = tomllib.load(handle)
    out = {}
    for name, cfg in raw["market"].items():
        times = {k: _time(cfg[k]) for k in ("open", "close", "break_start", "break_end", "pre", "after", "night", "day_start") if k in cfg}
        out[name] = HomeMarket(name, cfg["label"], cfg["city"], cfg["timezone"], covers_from=date.fromisoformat(cfg["covers_from"]),
                               covers_to=date.fromisoformat(cfg["covers_to"]), closed=frozenset(date.fromisoformat(d) for d in cfg["closed"]),
                               early={date.fromisoformat(d): _time(t) for d, t in cfg.get("early", {}).items()}, **times)
    return out


@lru_cache(maxsize=1)
def home_markets() -> dict[str, HomeMarket]:
    return load_home_markets()


class _Times:
    """Local wall-clock moments, collected and converted to UTC in one go."""

    def __init__(self) -> None:
        self.moments: list[np.datetime64] = []
        self.values: list[tuple[int, int]] = []

    def add(self, day: np.datetime64, minute: int, session: int, state: int = 0) -> None:
        self.moments.append(day.astype("datetime64[m]") + np.timedelta64(minute, "m"))
        self.values.append((session, state))

    def utc(self, timezone: str) -> tuple[np.ndarray, np.ndarray, np.ndarray]:
        """Moments in nanoseconds, session days and states, in order of time."""
        # Opening hours never fall into the hour that a clock change skips or repeats.
        local = pd.DatetimeIndex(np.array(self.moments, dtype="datetime64[ns]"))
        ns = local.tz_localize(timezone, ambiguous=False, nonexistent="shift_forward").tz_convert("UTC").as_unit("ns").asi8
        values = np.array(self.values)
        order = np.argsort(ns, kind="stable")   # at the same moment the later entry wins: the next day's night begins
        return ns[order], values[order, 0], values[order, 1]


def _calendar(market: HomeMarket, first: date, last: date) -> tuple[_Times, _Times, _Times]:
    """Every change of state between two days, the openings, and the closes."""
    changes, opens, closes = _Times(), _Times(), _Times()
    for ordinal in range(first.toordinal() - 6, last.toordinal() + 7):
        day = date.fromordinal(ordinal)
        if not market.is_session_day(day):
            continue
        here = np.datetime64(day, "D")
        before, close = here - _DAY, _minutes(market.early.get(day, market.close))
        closes.add(here, close, ordinal)
        if market.day_start is not None:
            start = _minutes(market.day_start)
            opens.add(before, start, ordinal)
            changes.add(before, start, ordinal, OPEN)
            # The daily pause: the next day begins the same evening.
            pause = close < start and market.is_session_day(date.fromordinal(ordinal + 1))
            changes.add(here, close, ordinal, BREAK if pause else CLOSED)
            continue
        opens.add(here, _minutes(market.open), ordinal)
        if market.night is not None:
            changes.add(before, _minutes(market.night), ordinal, NIGHT)
        if market.pre is not None:
            changes.add(here, _minutes(market.pre), ordinal, PRE)
        changes.add(here, _minutes(market.open), ordinal, OPEN)
        if market.break_start is not None and _minutes(market.break_start) < close:
            changes.add(here, _minutes(market.break_start), ordinal, BREAK)
            changes.add(here, _minutes(market.break_end), ordinal, OPEN)
        changes.add(here, close, ordinal, AFTER if market.after is not None else CLOSED)
        if market.after is not None:
            changes.add(here, close + _minutes(market.after) - _minutes(market.close), ordinal, CLOSED)
    return changes, opens, closes


@dataclass(frozen=True)
class HomeTimes:
    """What the home market did at each moment."""
    state: np.ndarray          # codes, see STATES
    session: np.ndarray        # ordinal of the session day the state belongs to
    since_open: np.ndarray     # minutes since the opening, NaN outside the trading day (the midday break belongs to it)
    until_close: np.ndarray    # minutes until the close of the day, NaN outside
    covered: np.ndarray        # False outside the years whose holidays are known


def home_times(index: pd.DatetimeIndex, market: HomeMarket) -> HomeTimes:
    if not len(index):
        none, empty = np.array([], dtype="int64"), np.array([], dtype="float64")
        return HomeTimes(none, none, empty, empty, none.astype(bool))
    stamps = index.tz_convert("UTC").as_unit("ns").asi8
    local = index.tz_convert(market.timezone)
    changes, opens, closes = _calendar(market, local.min().date(), local.max().date())
    moments, sessions, states = changes.utc(market.timezone)
    at = np.searchsorted(moments, stamps, side="right") - 1
    state, session = states[at], sessions[at]

    def of_day(times: _Times) -> np.ndarray:
        ns, days, _ = times.utc(market.timezone)
        return pd.Series(ns, index=days).reindex(session).to_numpy(dtype="float64")

    since, until = (stamps - of_day(opens)) / 60e9, (of_day(closes) - stamps) / 60e9
    trading = (since >= 0) & (until > 0)
    today = np.asarray(local.tz_localize(None).normalize(), dtype="datetime64[D]")
    covered = (today >= np.datetime64(market.covers_from)) & (today <= np.datetime64(market.covers_to))
    return HomeTimes(state, session, np.where(trading, since, np.nan), np.where(trading, until, np.nan), covered)
