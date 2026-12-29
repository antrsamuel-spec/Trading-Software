"""The event loop. See Notes/Reference/Fill Rules.md for the rules in plain words.

For each bar i, in order:
  0. A funding payment due at the very moment bar i opens is booked on the position held until then.
  1. Orders submitted after bar i-1 closed are tried on bar i:
       a. market orders fill at bar i's open, plus or minus slippage;
       b. the protective stop of the position is checked against bar i;
       c. resting stop orders, then limit orders, are checked against bar i's range.
  2. Equity is marked to market at bar i's close.
  3. The strategy sees bars 0..i and returns orders for bar i+1.

Fill rules (pessimistic where OHLC bars can't tell what happened first):
  * Market: next open, slippage against you.
  * Limit buy at L: fills only if the low is strictly BELOW L (price traded
    through, not just touched). Fill at L, or at the open if it gapped below L.
    Limit sell mirrors this. No slippage on limits.
  * Stop buy at S: triggers when the high reaches S. Fills at S, or at the open
    if it gapped above S, plus slippage. Stop sell mirrors this.
  * Protective stops are checked before take-profit limits in the same bar,
    so the worse outcome is assumed when both levels are inside one bar.
  * A protective stop placed by an entry that filled inside bar i is checked
    against the rest of bar i, assuming the adverse move came after the entry.
  * A payment later inside bar i (candles longer than an hour) is booked on the position held after the
    market orders at its open, before stops are checked. See payments.py; bars without these columns have none.
"""
from __future__ import annotations

import hashlib
import json
import math
from dataclasses import dataclass, field

import numpy as np
import pandas as pd

from ..contracts import ContractSpec
from .analysis import buy_and_hold, splits, with_excursions
from .config import ExecutionConfig
from .context import ORDERFLOW_COLUMNS, BarView, Context
from .metrics import Metrics, compute_metrics
from .payments import AT_OPEN, INSIDE
from .orders import BUY, LIMIT, MARKET, SELL, STOP, Fill, Order, Trade
from .strategy import Strategy

# 1.1: percent commission, session Sharpe; 1.2: risk layer; 1.3: builder prepare hook + definition hash (A-02);
# 1.4: funding payments and dividends of perpetual contracts (D-146)
ENGINE_VERSION = "1.4.0"


@dataclass
class BacktestResult:
    strategy: str
    params: dict
    symbol: str
    config: ExecutionConfig
    trades: list[Trade]
    fills: list[Fill]
    equity: pd.Series        # mark-to-market equity at each bar close, trading window only
    position: pd.Series      # position held at each bar close, trading window only
    decisions: list[tuple[int, tuple[Order, ...]]]
    metrics: Metrics
    fingerprint: str
    warnings: list[str] = field(default_factory=list)
    benchmark: pd.Series | None = None    # buy and hold over the same window (brief item 15)
    benchmark_funding: float = 0.0
    splits: dict = field(default_factory=dict)


def _iso(ns: int) -> str:
    return pd.Timestamp(ns, tz="UTC").isoformat()


def to_tick(price: float, tick: float, direction: str) -> float:
    """Snap a price onto the exchange's tick grid. Real orders can't sit between ticks.

    direction "down" or "up". Rounding to 9 places first stops 7779.25/0.25 from
    becoming 31116.999999 and dropping a whole tick.
    """
    ticks = round(price / tick, 9)
    whole = math.floor(ticks) if direction == "down" else math.ceil(ticks)
    return round(whole * tick, 10)


def _order_level(order: Order, tick: float) -> float:
    """Pessimistic snapping: limits become harder to reach, stops trigger later."""
    if order.kind == LIMIT:
        return to_tick(order.price, tick, "down" if order.side == BUY else "up")
    return to_tick(order.price, tick, "up" if order.side == BUY else "down")


class _Book:
    """Position, cash and trade records for one instrument."""

    def __init__(self, spec: ContractSpec, config: ExecutionConfig, times: np.ndarray):
        self.point_value = spec.point_value
        self.tick = spec.tick_size
        self.percent_model = spec.commission_model == "percent"
        self.per_contract = config.commission_per_contract_per_side
        self.rate = (config.commission_rate_per_side if config.commission_rate_per_side is not None
                     else spec.commission_rate_per_side)
        self.times = times
        self.position = 0
        self.average = 0.0
        self.entry_commission_per_unit = 0.0  # average commission paid to open each unit held
        self.funding_per_unit = 0.0           # payments received (+) or paid (-) so far for each unit held
        self.risk_per_unit = 0.0              # money to the protective stop, as set when the units were bought
        self.funding = 0.0                    # all payments of the test
        self.cash = config.initial_capital
        self.stop: float | None = None
        self.episode_start = 0
        self.episode_tag = ""
        self.fills: list[Fill] = []
        self.trades: list[Trade] = []

    def commission_for(self, quantity: int, price: float) -> float:
        """Per contract (CME) or a percentage of the fill's dollar value (crypto)."""
        if self.percent_model:
            return quantity * price * self.point_value * self.rate
        return quantity * self.per_contract

    def settle(self, rate: float, price: float) -> None:
        """A funding payment: with a rate above zero whoever is long pays, whoever is short receives."""
        if self.position == 0:
            return
        each = -float(np.sign(self.position)) * rate * price * self.point_value
        self.funding_per_unit += each
        self.funding += each * abs(self.position)
        self.cash += each * abs(self.position)

    def unrealized(self, price: float) -> float:
        return self.position * (price - self.average) * self.point_value

    def fill(self, i: int, side: str, quantity: int, price: float, kind: str, tag: str,
             slippage_points: float = 0.0, stop_distance: float | None = None, reason: str = "") -> None:
        signed = quantity if side == BUY else -quantity
        commission = self.commission_for(quantity, price)
        per_unit = commission / quantity
        self.cash -= commission
        self.fills.append(Fill(_iso(self.times[i]), i, side, quantity, price, kind, commission,
                               abs(slippage_points) * quantity * self.point_value, tag))
        remaining = signed
        if self.position != 0 and np.sign(signed) != np.sign(self.position):
            direction = int(np.sign(self.position))
            closing = min(abs(signed), abs(self.position))
            gross = (price - self.average) * closing * direction * self.point_value
            self.cash += gross
            # Entry-side commission of the units closed, plus this fill's share for them.
            trade_commission = closing * (self.entry_commission_per_unit + per_unit)
            funding = closing * self.funding_per_unit
            self.trades.append(Trade(
                direction="long" if direction > 0 else "short", quantity=closing,
                entry_time=_iso(self.times[self.episode_start]), entry_price=self.average,
                exit_time=_iso(self.times[i]), exit_price=price, bars_held=i - self.episode_start,
                gross_pnl=gross, commission=trade_commission, net_pnl=gross - trade_commission + funding,
                exit_reason=reason or tag or kind, entry_tag=self.episode_tag, funding=funding, risk=closing * self.risk_per_unit,
            ))
            self.position -= direction * closing
            remaining = signed + direction * closing
            if self.position == 0:
                self.average, self.stop, self.entry_commission_per_unit, self.funding_per_unit = 0.0, None, 0.0, 0.0
                self.risk_per_unit = 0.0
        if remaining != 0:
            if self.position == 0:
                self.episode_start, self.episode_tag = i, tag
            total = abs(self.position) + abs(remaining)
            self.average = (self.average * abs(self.position) + price * abs(remaining)) / total
            self.entry_commission_per_unit = (self.entry_commission_per_unit * abs(self.position)
                                              + per_unit * abs(remaining)) / total
            self.funding_per_unit *= abs(self.position) / total   # what was added now has not paid anything yet
            self.risk_per_unit = (self.risk_per_unit * abs(self.position)
                                  + (stop_distance or 0.0) * self.point_value * abs(remaining)) / total
            self.position += remaining
            if stop_distance is not None:
                # On the tick grid, rounded away from the entry: the pessimistic side.
                if self.position > 0:
                    self.stop = to_tick(price - stop_distance, self.tick, "down")
                else:
                    self.stop = to_tick(price + stop_distance, self.tick, "up")

    def allowed_quantity(self, order: Order) -> int:
        """Quantity actually executable, honouring reduce_only."""
        if not order.reduce_only:
            return order.quantity
        if self.position == 0 or np.sign(order.signed_quantity) == np.sign(self.position):
            return 0
        return min(order.quantity, abs(self.position))


def _check_protective_stop(book: _Book, i: int, o: float, h: float, l: float, slip: float) -> None:
    if book.position == 0 or book.stop is None:
        return
    level = book.stop
    if book.position > 0 and l <= level:
        price = (o if o <= level else level) - slip
        book.fill(i, SELL, book.position, price, "protective_stop", "protective stop", slip, reason="protective stop")
    elif book.position < 0 and h >= level:
        price = (o if o >= level else level) + slip
        book.fill(i, BUY, -book.position, price, "protective_stop", "protective stop", slip, reason="protective stop")


def _execute_bar(book: _Book, orders: list[Order], i: int, o: float, h: float, l: float, slip: float, rate: float = 0.0) -> None:
    for order in (x for x in orders if x.kind == MARKET):
        quantity = book.allowed_quantity(order)
        if quantity:
            price = o + slip if order.side == BUY else o - slip
            book.fill(i, order.side, quantity, price, MARKET, order.tag, slip, order.stop_distance)

    if rate:
        book.settle(rate, o)
    _check_protective_stop(book, i, o, h, l, slip)

    resting = [x for x in orders if x.kind == STOP] + [x for x in orders if x.kind == LIMIT]
    for order in resting:
        quantity = book.allowed_quantity(order)
        if not quantity:
            continue
        level = _order_level(order, book.tick)
        price = None
        slippage = 0.0
        if order.kind == STOP:
            if order.side == BUY and h >= level:
                price, slippage = max(o, level) + slip, slip
            elif order.side == SELL and l <= level:
                price, slippage = min(o, level) - slip, slip
        else:
            if order.side == BUY and l < level:
                price = min(o, level)
            elif order.side == SELL and h > level:
                price = max(o, level)
        if price is None:
            continue
        book.fill(i, order.side, quantity, price, order.kind, order.tag, slippage, order.stop_distance)
        # Pessimistic: a stop created inside this bar is assumed hit by the rest of it.
        _check_protective_stop(book, i, o, h, l, slip)


def risk_settings(strategy: Strategy) -> dict | None:
    risk = getattr(strategy, "risk", None)
    return risk.to_dict() if risk is not None else None


def fingerprint(bars: pd.DataFrame, strategy: Strategy, config: ExecutionConfig, trade_start: int, symbol: str) -> str:
    digest = hashlib.sha256()
    digest.update(bars.index.asi8.tobytes())
    for column in ("open", "high", "low", "close", "volume", *(c for c in (AT_OPEN, INSIDE) if c in bars.columns),
                   *sorted(c for c in bars.columns if c.startswith(("other:", "cot:", "spot:", "money:")))):
        # Fixed dtype: the same numbers must hash the same whether they came from a
        # download (maybe int) or the cache (float). Found by a failing test, F-023.
        digest.update(np.ascontiguousarray(bars[column].to_numpy(dtype="float64")).tobytes())
    digest.update(json.dumps({"engine": ENGINE_VERSION, "strategy": strategy.name, "params": strategy.params,
                              "risk": risk_settings(strategy),
                              "definition": getattr(strategy, "spec_digest", None),
                              "config": config.to_dict(), "trade_start": trade_start, "symbol": symbol},
                             sort_keys=True).encode())
    return digest.hexdigest()


def run_backtest(bars: pd.DataFrame, strategy: Strategy, spec: ContractSpec, config: ExecutionConfig,
                 trade_start: int = 0) -> BacktestResult:
    """Run ``strategy`` over ``bars`` (canonical format, completed bars only).

    Bars before ``trade_start`` are shown to the strategy for warm-up, but its
    orders there are discarded and they are excluded from the results.
    """
    n = len(bars)
    if n == 0:
        raise ValueError("No bars to backtest.")
    if not 0 <= trade_start < n:
        raise ValueError("trade_start must point inside the data")

    arrays = {
        "time": bars.index.asi8.copy(),
        "open": bars["open"].to_numpy(dtype="float64", copy=True),
        "high": bars["high"].to_numpy(dtype="float64", copy=True),
        "low": bars["low"].to_numpy(dtype="float64", copy=True),
        "close": bars["close"].to_numpy(dtype="float64", copy=True),
        "volume": bars["volume"].to_numpy(dtype="float64", copy=True),
    }
    for name in ORDERFLOW_COLUMNS:
        if name in bars.columns:
            arrays[name] = bars[name].to_numpy(dtype="float64", copy=True)
    for array in arrays.values():
        array.flags.writeable = False
    prepare = getattr(strategy, "prepare", None)
    if prepare is not None:
        # Builder strategies precompute causal indicators once (D-066); they get a copy.
        prepare(bars.copy(), spec)
    o, h, l, c, times = arrays["open"], arrays["high"], arrays["low"], arrays["close"], arrays["time"]

    none = np.zeros(n)
    due_open, due_inside = (bars[c].to_numpy(dtype="float64") if c in bars.columns else none for c in (AT_OPEN, INSIDE))

    slip = config.slippage_ticks * spec.tick_size
    book = _Book(spec, config, times)
    equity = np.empty(n)
    position = np.empty(n, dtype="int64")
    decisions: list[tuple[int, tuple[Order, ...]]] = []
    pending: list[Order] = []

    for i in range(n):
        if due_open[i]:
            book.settle(due_open[i], o[i])
        if pending:
            _execute_bar(book, pending, i, o[i], h[i], l[i], slip, due_inside[i])
        else:
            if due_inside[i]:
                book.settle(due_inside[i], o[i])
            _check_protective_stop(book, i, o[i], h[i], l[i], slip)
        pending = []

        equity[i] = book.cash + book.unrealized(c[i])
        position[i] = book.position

        ctx = Context(BarView(arrays, i + 1), book.position,
                      book.average if book.position else None, book.stop, float(equity[i]), strategy.params)
        orders = list(strategy.on_bar(ctx) or [])
        for order in orders:
            if not isinstance(order, Order):
                raise TypeError(f"{strategy.label} returned {order!r}; on_bar must return Order objects")
        if orders:
            decisions.append((i, tuple(orders)))
        if i >= trade_start and i < n - 1:
            pending = orders

    if config.close_at_end and book.position != 0:
        side = SELL if book.position > 0 else BUY
        price = c[-1] - slip if side == SELL else c[-1] + slip
        book.fill(n - 1, side, abs(book.position), price, "end_of_data", "end of data", slip, reason="end of data")
        equity[-1] = book.cash
        position[-1] = 0

    index = bars.index[trade_start:]
    equity_series = pd.Series(equity[trade_start:], index=index, name="equity")
    position_series = pd.Series(position[trade_start:], index=index, name="position")
    window_trades = with_excursions(book.trades, bars, spec.point_value)  # all inside the window: earlier orders were discarded
    metrics = compute_metrics(window_trades, book.fills, equity_series, position_series,
                              config.initial_capital, spec.session, spec.session.annualization_days, book.funding)
    benchmark, benchmark_funding = buy_and_hold(bars, trade_start, spec, config, due_open, due_inside)
    return BacktestResult(strategy.name, dict(strategy.params), spec.symbol, config, window_trades, book.fills,
                          equity_series, position_series, decisions, metrics,
                          fingerprint(bars, strategy, config, trade_start, spec.symbol),
                          benchmark=benchmark, benchmark_funding=benchmark_funding,
                          splits=splits(window_trades, bars))
