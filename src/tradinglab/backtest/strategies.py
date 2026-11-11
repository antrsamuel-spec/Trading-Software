"""Two EXAMPLE strategies. They exist to exercise the engine.

They are not recommendations, and nothing here claims they make money.
"""
from __future__ import annotations

import numpy as np

from .context import Context
from .orders import BUY, SELL, Order, market
from .strategy import Param, Strategy

EXAMPLE_NOTICE = "Example for testing the engine only. Not a recommendation; no claim of profitability."


class SmaCrossover(Strategy):
    name = "sma_crossover"
    label = "Moving-average crossover (example)"
    description = ("Goes long when the fast simple moving average of closes crosses above the slow one, "
                   "and short when it crosses below. Always in the market after the first cross. "
                   + EXAMPLE_NOTICE)
    parameters = (
        Param("fast", "int", 10, 2, 500, "Bars in the fast average"),
        Param("slow", "int", 30, 3, 2000, "Bars in the slow average"),
        Param("quantity", "int", 1, 1, 100, "Contracts per position"),
    )

    @classmethod
    def check(cls, params: dict) -> None:
        if params["fast"] >= params["slow"]:
            raise ValueError("fast must be smaller than slow")

    def on_bar(self, ctx: Context) -> list[Order]:
        fast, slow, quantity = self.params["fast"], self.params["slow"], self.params["quantity"]
        close = ctx.bars.close
        if len(close) < slow + 1:
            return []
        fast_now, slow_now = close[-fast:].mean(), close[-slow:].mean()
        fast_before, slow_before = close[-fast - 1:-1].mean(), close[-slow - 1:-1].mean()
        if fast_before <= slow_before and fast_now > slow_now:
            target, tag = quantity, "fast crossed above slow"
        elif fast_before >= slow_before and fast_now < slow_now:
            target, tag = -quantity, "fast crossed below slow"
        else:
            return []
        change = target - ctx.position
        if change == 0:
            return []
        return [market(BUY if change > 0 else SELL, abs(change), tag=tag)]


class BreakoutAtrStop(Strategy):
    name = "breakout_atr"
    label = "Channel breakout with ATR stop (example)"
    description = ("Enters long when a bar closes above the highest high of the previous N bars, short when "
                   "it closes below the lowest low. Each entry gets a protective stop K x ATR away from the "
                   "fill. Exits on the stop or when price closes beyond the opposite channel. "
                   "ATR here is the simple average of true range. " + EXAMPLE_NOTICE)
    parameters = (
        Param("lookback", "int", 20, 2, 1000, "Bars in the breakout channel (current bar excluded)"),
        Param("atr_period", "int", 14, 2, 500, "Bars in the ATR average"),
        Param("atr_multiple", "float", 2.0, 0.1, 20.0, "Stop distance in ATRs"),
        Param("quantity", "int", 1, 1, 100, "Contracts per position"),
    )

    @staticmethod
    def average_true_range(high: np.ndarray, low: np.ndarray, close: np.ndarray, period: int) -> float:
        h, l, previous = high[-period:], low[-period:], close[-period - 1:-1]
        true_range = np.maximum(h - l, np.maximum(np.abs(h - previous), np.abs(l - previous)))
        return float(true_range.mean())

    def on_bar(self, ctx: Context) -> list[Order]:
        lookback, period = self.params["lookback"], self.params["atr_period"]
        multiple, quantity = self.params["atr_multiple"], self.params["quantity"]
        bars = ctx.bars
        if len(bars) < max(lookback, period) + 1:
            return []
        channel_high = bars.high[-lookback - 1:-1].max()
        channel_low = bars.low[-lookback - 1:-1].min()
        last = bars.close[-1]

        if ctx.position > 0 and last < channel_low:
            return [market(SELL, ctx.position, reduce_only=True, tag="closed below channel")]
        if ctx.position < 0 and last > channel_high:
            return [market(BUY, -ctx.position, reduce_only=True, tag="closed above channel")]
        if ctx.position != 0:
            return []

        distance = multiple * self.average_true_range(bars.high, bars.low, bars.close, period)
        if distance <= 0:
            return []
        if last > channel_high:
            return [market(BUY, quantity, stop_distance=distance, tag="breakout up")]
        if last < channel_low:
            return [market(SELL, quantity, stop_distance=distance, tag="breakout down")]
        return []


from .orderflow_strategies import ORDERFLOW_STRATEGIES  # noqa: E402

STRATEGIES: dict[str, type[Strategy]] = {cls.name: cls for cls in (SmaCrossover, BreakoutAtrStop, *ORDERFLOW_STRATEGIES)}


BUILDER_PREFIX = "builder:"


def strategy_class(name: str) -> type[Strategy]:
    """Built-in strategies by name; 'builder:<id>' loads a saved builder strategy (Phase 7)."""
    if name.startswith(BUILDER_PREFIX):
        from ..builder.store import load
        from ..builder.strategy import make_builder_class
        slug = name[len(BUILDER_PREFIX):]
        return make_builder_class(slug, load(slug))
    try:
        return STRATEGIES[name]
    except KeyError:
        raise ValueError(f"Unknown strategy '{name}'. Available: {', '.join(STRATEGIES)}.") from None


def make_strategy(name: str, params: dict | None = None) -> Strategy:
    return strategy_class(name)(**(params or {}))
