"""Data-quality check: which bars should exist but don't.

Expected bars = every interval-aligned bar open during open market time, between
the first and last bar received. Missing bars are counted, not filled in. For 1m
data, quiet overnight minutes with no trades are often legitimately absent.
"""
from __future__ import annotations

from dataclasses import asdict, dataclass

import pandas as pd

from .contracts import SessionSpec
from .data.schema import interval_delta
from .sessions import classify_bars


@dataclass(frozen=True)
class GapReport:
    expected: int
    present: int
    missing: int
    unexpected: int  # bars received during closed market time
    present_pct: float
    largest_gap_start: str | None
    largest_gap_bars: int
    calendar_covers_range: bool

    def to_dict(self) -> dict:
        return asdict(self)


def gap_report(bars: pd.DataFrame, interval: str, spec: SessionSpec) -> GapReport:
    if bars.empty:
        return GapReport(0, 0, 0, 0, 0.0, None, 0, False)
    delta = interval_delta(interval)
    grid = pd.date_range(bars.index[0].floor(delta), bars.index[-1], freq=delta, tz="UTC").as_unit("ns")
    expected = grid[classify_bars(grid, spec)["session"].to_numpy() != "closed"]
    received = bars.index
    missing = expected.difference(received)
    sessions = classify_bars(received, spec)["session"].to_numpy()
    unexpected = int((sessions == "closed").sum())

    largest_start, largest_len = None, 0
    if len(missing):
        position = pd.Series(expected.get_indexer(missing), index=missing)
        run_id = (position.diff() != 1).cumsum()
        runs = position.groupby(run_id)
        longest = runs.size().idxmax()
        largest_len = int(runs.size().max())
        largest_start = runs.get_group(longest).index[0].isoformat()

    first_day = bars.index[0].tz_convert(spec.timezone).date()
    last_day = bars.index[-1].tz_convert(spec.timezone).date()
    covered = spec.calendar_covers(first_day) and spec.calendar_covers(last_day)
    present = len(expected) - len(missing)
    pct = round(100.0 * present / len(expected), 2) if len(expected) else 100.0
    return GapReport(len(expected), present, len(missing), unexpected, pct, largest_start, largest_len, covered)
