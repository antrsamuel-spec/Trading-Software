"""Data-quality check: which bars should exist but don't.

Expected bars = every interval-aligned bar open during open market time, between
the first and last bar received. Missing bars are counted, not filled in. For 1m
data, quiet overnight minutes with no trades are often legitimately absent.
"""
from __future__ import annotations

from dataclasses import asdict, dataclass

import numpy as np
import pandas as pd

from .data.resample import DERIVED, bucket_starts, is_derived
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
    if is_derived(interval):
        # Expected derived bars = the buckets of the expected base bars (D-085).
        base = interval_delta(DERIVED[interval])
        grid = pd.date_range(bars.index[0].floor(base), bars.index[-1] + delta - base, freq=base, tz="UTC").as_unit("ns")
        open_grid = grid[classify_bars(grid, spec)["session"].to_numpy() != "closed"]
        starts = bucket_starts(open_grid, interval, spec)
        expected = pd.DatetimeIndex(starts.dropna().unique()).sort_values()
        expected = expected[(expected >= bars.index[0]) & (expected <= bars.index[-1])]
    else:
        grid = pd.date_range(bars.index[0].floor(delta), bars.index[-1], freq=delta, tz="UTC").as_unit("ns")
        expected = grid[classify_bars(grid, spec)["session"].to_numpy() != "closed"]
    received = bars.index
    missing = expected.difference(received)
    sessions = classify_bars(received, spec)["session"].to_numpy()
    unexpected = int((sessions == "closed").sum())

    largest_start, largest_len = None, 0
    if len(missing):
        # Runs of consecutive missing bars (F-056: the old groupby version crashed with exactly one missing bar).
        position = expected.get_indexer(missing)
        run_starts = np.concatenate([[0], np.flatnonzero(np.diff(position) != 1) + 1])
        run_lengths = np.diff(np.concatenate([run_starts, [len(position)]]))
        longest = int(run_lengths.argmax())
        largest_len = int(run_lengths[longest])
        largest_start = missing[run_starts[longest]].isoformat()

    first_day = bars.index[0].tz_convert(spec.timezone).date()
    last_day = bars.index[-1].tz_convert(spec.timezone).date()
    covered = spec.calendar_covers(first_day) and spec.calendar_covers(last_day)
    present = len(expected) - len(missing)
    pct = round(100.0 * present / len(expected), 2) if len(expected) else 100.0
    return GapReport(len(expected), present, len(missing), unexpected, pct, largest_start, largest_len, covered)
