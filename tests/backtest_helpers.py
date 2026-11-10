"""Builders shared by the backtest tests."""
from __future__ import annotations

import numpy as np
import pandas as pd

from conftest import utc
from tradinglab.backtest.config import ExecutionConfig
from tradinglab.backtest.strategy import Strategy

START = utc(2026, 1, 14, 15, 0)  # Wednesday, regular trading hours


def ohlc_bars(rows, start=START, minutes=5) -> pd.DataFrame:
    """rows: (open, high, low, close) tuples, one 5-minute bar each."""
    index = pd.date_range(start, periods=len(rows), freq=f"{minutes}min", tz="UTC", name="ts").as_unit("ns")
    frame = pd.DataFrame(rows, columns=["open", "high", "low", "close"], index=index, dtype="float64")
    frame["volume"] = np.full(len(rows), 100, dtype="int64")
    return frame


def flat_rows(count, price=100.0):
    return [(price, price + 0.5, price - 0.5, price)] * count


def wave_bars(count=600, start=START, minutes=5, seed=7) -> pd.DataFrame:
    """Deterministic up-and-down series on the 0.25 tick grid, so strategies trade."""
    t = np.arange(count)
    noise = np.random.default_rng(seed).integers(-2, 3, count) * 0.25
    close = np.round((5000 + 20 * np.sin(t / 25) + 0.02 * t + noise) / 0.25) * 0.25
    open_ = np.concatenate([[close[0]], close[:-1]])
    high = np.maximum(open_, close) + 0.5
    low = np.minimum(open_, close) - 0.5
    index = pd.date_range(start, periods=count, freq=f"{minutes}min", tz="UTC", name="ts").as_unit("ns")
    return pd.DataFrame({"open": open_, "high": high, "low": low, "close": close,
                         "volume": np.full(count, 50, dtype="int64")}, index=index)


def config(**overrides) -> ExecutionConfig:
    base = dict(commission_per_contract_per_side=2.5, slippage_ticks=1, initial_capital=100_000.0,
                close_at_end=False, annualization_days=252)
    base.update(overrides)
    return ExecutionConfig(**base)


class Scripted(Strategy):
    """Submits pre-planned orders: {bar index: [orders]}."""

    name = "scripted"
    label = "Scripted test strategy"

    def __init__(self, plan):
        self.params = {}
        self.plan = plan
        self.seen_lengths = []

    def on_bar(self, ctx):
        self.seen_lengths.append(len(ctx.bars))
        return self.plan.get(ctx.index, [])
