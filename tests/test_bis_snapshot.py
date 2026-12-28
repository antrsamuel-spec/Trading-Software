"""The script that makes the stored copy of BIS statistics (scripts/bis_snapshot.py)."""

from __future__ import annotations

import importlib.util
from pathlib import Path

spec = importlib.util.spec_from_file_location("bis_snapshot", Path(__file__).parents[1] / "scripts" / "bis_snapshot.py")
snap = importlib.util.module_from_spec(spec)
spec.loader.exec_module(snap)


def test_rates_keep_only_the_days_of_change_and_mark_gaps():
    days = [("2026-01-01", "4"), ("2026-01-02", "4"), ("2026-01-03", "3.75"), ("2026-01-04", "NaN"), ("2026-01-19", "3.75"), ("2026-01-20", "3.75")]
    assert snap.changes(days) == {"end": "2026-01-20", "changes": [["2026-01-01", 4.0], ["2026-01-03", 3.75], ["2026-01-04", None], ["2026-01-19", 3.75]]}


def test_old_daily_values_are_thinned_to_the_last_of_each_month():
    days = [("2024-01-02", "1"), ("2024-01-31", "2"), ("2024-02-01", "3"), ("2026-06-01", "4"), ("2026-06-02", "5")]
    assert snap.thinned(days, "2026-01-01") == [["2024-01-31", 2.0], ["2024-02-01", 3.0], ["2026-06-01", 4.0], ["2026-06-02", 5.0]]


def test_missing_values_are_left_out():
    assert snap.series([("2026-01", ""), ("2026-02", "NaN"), ("2026-03", "2.5")]) == [["2026-03", 2.5]]
