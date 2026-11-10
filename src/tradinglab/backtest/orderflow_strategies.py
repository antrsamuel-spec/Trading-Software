"""Three EXAMPLE order-flow strategies (Phase 5). They need exact trade data (BTC, ETH).

They exist to show how order-flow data can be tested. They are not
recommendations, and nothing here claims they make money. Each one holds a
position for a fixed number of bars unless an opposite signal comes first.
"""
from __future__ import annotations

from .context import Context
from .orders import BUY, SELL, Order, market
from .strategies import EXAMPLE_NOTICE
from .strategy import Param, Strategy

HOLD = Param("hold_bars", "int", 6, 1, 500, "Bars to stay in a trade before closing it")
QUANTITY = Param("quantity", "int", 1, 1, 100, "Position size (whole coins for crypto)")


class _HoldingStrategy(Strategy):
    """Shared plumbing: turn a signal (+1, -1, 0) into orders, with a time-based exit."""

    needs_orderflow = True

    def __init__(self, **params):
        super().__init__(**params)
        self._entered_at: int | None = None

    def signal(self, ctx: Context) -> tuple[int, str]:
        raise NotImplementedError

    def on_bar(self, ctx: Context) -> list[Order]:
        quantity, hold = self.params["quantity"], self.params["hold_bars"]
        if ctx.position == 0:
            self._entered_at = None
        elif self._entered_at is None:
            self._entered_at = ctx.index - 1  # filled at this bar's open, decided one bar earlier
        direction, tag = self.signal(ctx)
        current = 1 if ctx.position > 0 else -1 if ctx.position < 0 else 0
        if direction != 0 and direction != current:
            target = direction * quantity
            self._entered_at = ctx.index
        elif current != 0 and self._entered_at is not None and ctx.index - self._entered_at >= hold:
            target, tag = 0, f"held {hold} bars"
            self._entered_at = None
        else:
            return []
        change = target - ctx.position
        if change == 0:
            return []
        return [market(BUY if change > 0 else SELL, abs(change), tag=tag)]


class StackedImbalance(_HoldingStrategy):
    name = "stacked_imbalance"
    label = "Stacked imbalance, order flow (example)"
    description = ("Goes long when a bar has at least N adjacent price rows where buyers lifted the ask 3x "
                   "harder than sellers hit the row below (a stacked buy imbalance) and the bar's delta is "
                   "positive; short on the mirror image. Holds for a fixed number of bars. Needs trade data "
                   "(BTC, ETH). " + EXAMPLE_NOTICE)
    parameters = (Param("stack", "int", 3, 1, 50, "Adjacent imbalance rows needed"), HOLD, QUANTITY)

    def signal(self, ctx: Context) -> tuple[int, str]:
        b, stack = ctx.bars, self.params["stack"]
        if b.buy_stack[-1] >= stack and b.delta[-1] > 0 and b.buy_stack[-1] > b.sell_stack[-1]:
            return 1, f"{int(b.buy_stack[-1])} stacked buy imbalances"
        if b.sell_stack[-1] >= stack and b.delta[-1] < 0 and b.sell_stack[-1] > b.buy_stack[-1]:
            return -1, f"{int(b.sell_stack[-1])} stacked sell imbalances"
        return 0, ""


class DeltaDivergence(_HoldingStrategy):
    name = "delta_divergence"
    label = "Delta divergence, order flow (example)"
    description = ("Fades a new N-bar high made while sellers were the aggressors (negative delta): goes "
                   "short. Mirror image at a new N-bar low with positive delta: goes long. The idea is that "
                   "a breakout without aggressive support may fail. Holds for a fixed number of bars. Needs "
                   "trade data (BTC, ETH). " + EXAMPLE_NOTICE)
    parameters = (Param("lookback", "int", 20, 2, 1000, "Bars the new high or low must exceed"), HOLD, QUANTITY)

    def signal(self, ctx: Context) -> tuple[int, str]:
        b, n = ctx.bars, self.params["lookback"]
        if len(b) < n + 1:
            return 0, ""
        prior_high, prior_low = b.high[-n - 1:-1].max(), b.low[-n - 1:-1].min()
        if b.high[-1] > prior_high and b.delta[-1] < 0:
            return -1, "new high, sellers aggressive"
        if b.low[-1] < prior_low and b.delta[-1] > 0:
            return 1, "new low, buyers aggressive"
        return 0, ""


class DeltaMomentum(_HoldingStrategy):
    name = "delta_momentum"
    label = "Delta momentum, order flow (example)"
    description = ("Adds up delta over the last N bars and divides by their volume: the share of volume "
                   "that was net aggressive buying (+) or selling (-). Goes long above the threshold, short "
                   "below minus the threshold. Holds for a fixed number of bars. Needs trade data (BTC, "
                   "ETH). " + EXAMPLE_NOTICE)
    parameters = (Param("lookback", "int", 12, 1, 1000, "Bars to add up"),
                  Param("threshold", "float", 0.1, 0.0, 1.0, "Net aggressive share needed, 0 to 1"), HOLD, QUANTITY)

    def signal(self, ctx: Context) -> tuple[int, str]:
        b, n, t = ctx.bars, self.params["lookback"], self.params["threshold"]
        if len(b) < n:
            return 0, ""
        volume = b.volume[-n:].sum()
        if volume <= 0:
            return 0, ""
        share = b.delta[-n:].sum() / volume
        if share > t:
            return 1, f"net buying {share:.0%} of volume"
        if share < -t:
            return -1, f"net selling {-share:.0%} of volume"
        return 0, ""


ORDERFLOW_STRATEGIES = (StackedImbalance, DeltaDivergence, DeltaMomentum)
