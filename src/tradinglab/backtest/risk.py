"""Risk management that wraps ANY strategy (Phase 4).

The strategy decides when to enter and exit; this layer decides how much,
where the protective stop goes, where profit is taken, and when to stop for
the day. Everything is computed from bars already visible at the decision, so
the look-ahead guarantee is unchanged.

  stop        strategy (its own), none, points, atr (multiple of ATR), percent (of price)
  target      none, r_multiple (reward = R x the stop distance), points
  sizing      fixed (the strategy's quantity), risk_percent (equity at risk per trade)
  time exit   close after this many bars in a trade (0 = off)
  daily loss  flatten and stop entering for the rest of the trading day once
              equity has fallen this many dollars since the day began (0 = off)

Timing (pessimistic): the stop is attached at the entry fill and is active in
the entry bar itself; the take-profit order is placed after the entry bar
closes, so it can fill from the next bar on.
"""
from __future__ import annotations

import math
from dataclasses import asdict, dataclass

import numpy as np

from ..contracts import ContractSpec
from ..sessions import trading_day
from .context import Context
from .orders import BUY, LIMIT, MARKET, SELL, Order, limit, market
from .strategy import Strategy

STOP_MODES = ("strategy", "none", "points", "atr", "percent")
TARGET_MODES = ("none", "r_multiple", "points")
SIZING_MODES = ("fixed", "risk_percent")


@dataclass(frozen=True)
class RiskConfig:
    stop_mode: str = "strategy"
    stop_value: float = 0.0
    atr_period: int = 14
    target_mode: str = "none"
    target_value: float = 0.0
    sizing_mode: str = "fixed"
    risk_percent: float = 1.0
    max_bars_in_trade: int = 0
    daily_loss_limit: float = 0.0

    def __post_init__(self) -> None:
        def need(ok: bool, message: str) -> None:
            if not ok:
                raise ValueError(message)
        need(self.stop_mode in STOP_MODES, f"stop_mode must be one of {STOP_MODES}")
        need(self.target_mode in TARGET_MODES, f"target_mode must be one of {TARGET_MODES}")
        need(self.sizing_mode in SIZING_MODES, f"sizing_mode must be one of {SIZING_MODES}")
        need(self.stop_mode in ("strategy", "none") or self.stop_value > 0, "the stop needs a value above 0")
        need(self.stop_mode != "percent" or self.stop_value < 50, "a percentage stop must be below 50%")
        need(2 <= self.atr_period <= 500, "ATR period must be between 2 and 500")
        need(self.target_mode == "none" or self.target_value > 0, "the target needs a value above 0")
        need(self.target_mode != "r_multiple" or self.stop_mode != "none",
             "a risk-to-reward target needs a stop: the reward is measured in multiples of the stop distance")
        need(self.sizing_mode != "risk_percent" or self.stop_mode != "none",
             "sizing by risk needs a stop: the risk per trade is the stop distance")
        need(0 < self.risk_percent <= 10, "risk per trade must be between 0 and 10% of equity")
        need(self.max_bars_in_trade >= 0, "maximum bars in a trade cannot be negative")
        need(self.daily_loss_limit >= 0, "the daily loss limit cannot be negative")

    @property
    def is_default(self) -> bool:
        return self == RiskConfig()

    def to_dict(self) -> dict:
        return asdict(self)


def average_true_range(high, low, close, period: int) -> float | None:
    if len(close) < period + 1:
        return None
    h, l, previous = np.asarray(high[-period:]), np.asarray(low[-period:]), np.asarray(close[-period - 1:-1])
    true_range = np.maximum(h - l, np.maximum(np.abs(h - previous), np.abs(l - previous)))
    return float(true_range.mean())


class RiskManaged(Strategy):
    """Wraps a strategy; its entries get the configured stop, target and size."""

    def __init__(self, inner: Strategy, risk: RiskConfig, spec: ContractSpec):
        self.inner, self.risk, self.spec = inner, risk, spec
        self.name, self.label, self.description = inner.name, inner.label, inner.description
        self.params = inner.params
        self.spec_digest = getattr(inner, "spec_digest", None)
        if hasattr(inner, "prepare"):
            self.prepare = inner.prepare
        self.skipped_entries = 0
        self._last_position = 0
        self._entry_bar: int | None = None
        self._pending_distance: float | None = None
        self._distance: float | None = None   # stop distance of the open position, in points
        self._day = None
        self._day_start_equity = 0.0
        self._halted = False

    # -- helpers -----------------------------------------------------------------------
    def _stop_distance(self, ctx: Context, order: Order) -> float | None:
        mode, value = self.risk.stop_mode, self.risk.stop_value
        if mode == "strategy":
            return order.stop_distance
        if mode == "none":
            return None
        if mode == "points":
            return value
        if mode == "percent":
            return ctx.bars.close[-1] * value / 100.0
        atr = average_true_range(ctx.bars.high, ctx.bars.low, ctx.bars.close, self.risk.atr_period)
        return None if atr is None or atr <= 0 else value * atr

    def _quantity(self, ctx: Context, order_quantity: int, distance: float | None) -> int:
        if self.risk.sizing_mode == "fixed" or distance is None:
            return order_quantity
        risk_dollars = ctx.equity * self.risk.risk_percent / 100.0
        return math.floor(risk_dollars / (distance * self.spec.point_value))

    def _entry(self, ctx: Context, order: Order, quantity: int) -> list[Order]:
        distance = self._stop_distance(ctx, order)
        quantity = self._quantity(ctx, quantity, distance)
        if quantity < 1:
            self.skipped_entries += 1  # stop too wide for the risk budget at whole-contract size
            return []
        self._pending_distance = distance
        kwargs = dict(stop_distance=distance, tag=order.tag)
        if order.kind == MARKET:
            return [market(order.side, quantity, **kwargs)]
        return [Order(order.side, quantity, order.kind, price=order.price, **kwargs)]

    def _flatten(self, ctx: Context, reason: str) -> list[Order]:
        side = SELL if ctx.position > 0 else BUY
        return [market(side, abs(ctx.position), reduce_only=True, tag=reason)]

    # -- the strategy interface --------------------------------------------------------
    def on_bar(self, ctx: Context) -> list[Order]:
        orders = list(self.inner.on_bar(ctx) or [])  # the inner strategy always sees every bar
        now_index = ctx.index

        # A new position (or a reversal) was filled on this bar's open.
        if ctx.position != 0 and np.sign(ctx.position) != np.sign(self._last_position):
            self._entry_bar = now_index
            self._distance = self._pending_distance
        if ctx.position == 0:
            self._entry_bar, self._distance = None, None
        self._last_position = ctx.position

        if self.risk.daily_loss_limit > 0:
            moment = ctx.bars.time[-1]
            from datetime import datetime, timezone
            day = trading_day(datetime.fromtimestamp(moment / 1e9, tz=timezone.utc), self.spec.session)
            if day != self._day:
                self._day, self._day_start_equity, self._halted = day, ctx.equity, False
            if ctx.equity - self._day_start_equity <= -self.risk.daily_loss_limit:
                self._halted = True
            if self._halted:
                return self._flatten(ctx, "daily loss limit") if ctx.position else []

        if (ctx.position and self.risk.max_bars_in_trade and self._entry_bar is not None
                and now_index - self._entry_bar >= self.risk.max_bars_in_trade):
            return self._flatten(ctx, "time exit")

        out: list[Order] = []
        position = ctx.position
        for order in orders:
            signed = order.signed_quantity
            if order.reduce_only or (position and np.sign(signed) != np.sign(position) and abs(signed) <= abs(position)):
                out.append(order)  # exits pass through unchanged
                position += signed if not order.reduce_only else 0
                continue
            if position and np.sign(signed) != np.sign(position):
                # Reversal: close the old position, then size the new one separately.
                out.append(market(order.side, abs(position), reduce_only=True, tag=order.tag))
                out.extend(self._entry(ctx, order, abs(signed) - abs(position)))
                position = 0
                continue
            out.extend(self._entry(ctx, order, order.quantity))

        if ctx.position and self.risk.target_mode != "none" and ctx.average_price is not None:
            if self.risk.target_mode == "r_multiple":
                reward = None if self._distance is None else self.risk.target_value * self._distance
            else:
                reward = self.risk.target_value
            closing_now = any(o.reduce_only and o.kind == MARKET for o in out)
            if reward and not closing_now:
                long = ctx.position > 0
                level = ctx.average_price + reward if long else ctx.average_price - reward
                out.append(limit(SELL if long else BUY, abs(ctx.position), level, reduce_only=True, tag="take profit"))
        return out
