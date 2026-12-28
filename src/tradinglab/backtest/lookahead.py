"""Look-ahead check: decisions at bar i must not depend on anything after bar i.

For each cut point the strategy is run three ways:
  1. on all bars;
  2. on bars before the cut only (the future removed);
  3. on all bars with everything from the cut onward MIRRORED around the
     close just before it, so every later rise becomes a fall.
Every decision made before the cut must be identical in all three runs.

Mirroring matters: a strategy peeking one bar ahead behaves the same on a
truncated series almost everywhere, but mirrored data flips what it would see
at the cut, which forces a different decision there (F-016).

Limit: this catches future data reaching a strategy through the engine. It
cannot catch a strategy that reads data it obtained elsewhere.
"""
from __future__ import annotations

from typing import Callable

import pandas as pd

from ..contracts import ContractSpec
from .config import ExecutionConfig
from .engine import run_backtest
from .strategy import Strategy


def mirror_after(bars: pd.DataFrame, cut: int) -> pd.DataFrame:
    """Reflect every price from ``cut`` on around the close of bar ``cut - 1``."""
    out = bars.copy()
    pivot = 2.0 * bars["close"].iloc[cut - 1]
    later = slice(cut, None)
    out.iloc[later, out.columns.get_loc("open")] = pivot - bars["open"].iloc[later]
    out.iloc[later, out.columns.get_loc("close")] = pivot - bars["close"].iloc[later]
    out.iloc[later, out.columns.get_loc("high")] = pivot - bars["low"].iloc[later]
    out.iloc[later, out.columns.get_loc("low")] = pivot - bars["high"].iloc[later]
    for column in (c for c in bars.columns if c.startswith(("other:", "cot:", "spot:", "money:"))):   # other markets and reports turn round as well
        out.iloc[later, out.columns.get_loc(column)] = 2.0 * bars[column].iloc[cut - 1] - bars[column].iloc[later]
    if "delta" in bars.columns:
        # Order flow is mirrored too: buyers become sellers from the cut on (F-033).
        for a, b in (("buy_volume", "sell_volume"), ("buy_stack", "sell_stack"), ("edge_buy", "edge_sell"), ("held_buy", "held_sell")):
            out.iloc[later, out.columns.get_loc(a)] = bars[b].iloc[later].to_numpy()
            out.iloc[later, out.columns.get_loc(b)] = bars[a].iloc[later].to_numpy()
        out.iloc[later, out.columns.get_loc("delta")] = -bars["delta"].iloc[later]
        cum_pivot = 2.0 * bars["cum_delta"].iloc[cut - 1]
        out.iloc[later, out.columns.get_loc("cum_delta")] = cum_pivot - bars["cum_delta"].iloc[later]
        out.iloc[later, out.columns.get_loc("poc")] = pivot - bars["poc"].iloc[later]
    return out


def lookahead_violations(make: Callable[[], Strategy], bars: pd.DataFrame, spec: ContractSpec,
                         config: ExecutionConfig, cut_points: list[int]) -> list[str]:
    full = dict(run_backtest(bars, make(), spec, config).decisions)
    problems = []
    for cut in cut_points:
        if not 1 <= cut < len(bars):
            raise ValueError(f"cut point {cut} must be inside the data")
        variants = {
            "removed": bars.iloc[:cut],
            "mirrored": mirror_after(bars, cut),
        }
        for label, data in variants.items():
            other = dict(run_backtest(data, make(), spec, config).decisions)
            for i in range(cut):
                if full.get(i, ()) != other.get(i, ()):
                    problems.append(f"decision at bar {i} changed when bars from {cut} on were {label}: "
                                    f"{full.get(i, ())} vs {other.get(i, ())}")
                    break
    return problems
