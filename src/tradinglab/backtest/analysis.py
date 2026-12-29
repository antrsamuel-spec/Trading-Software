"""Beside a backtest (brief items 15 and 16): buying and holding over the same window, how far each trade went
against and for the position, and the results split by when and how the trades were made. Nothing here changes a
result: it only describes it."""
from __future__ import annotations

from dataclasses import replace

import numpy as np
import pandas as pd

from ..contracts import ContractSpec
from .config import ExecutionConfig
from .orders import Trade

WEEKDAYS = ("Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday")
MONTHS = ("January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December")
REGIME_BARS = 50


def buy_and_hold(bars: pd.DataFrame, trade_start: int, spec: ContractSpec, config: ExecutionConfig,
                 funding_open: np.ndarray, funding_inside: np.ndarray) -> tuple[pd.Series, float]:
    """(equity at each candle close, funding paid or received) for all the capital bought at the window's first
    open and, if the backtest closes at its end, sold at the last close. No leverage."""
    o, c = bars["open"].to_numpy(dtype="float64"), bars["close"].to_numpy(dtype="float64")
    slip, pv = config.slippage_ticks * spec.tick_size, spec.point_value
    entry = o[trade_start] + slip
    quantity = config.initial_capital / (entry * pv)
    rate = (config.commission_rate_per_side if config.commission_rate_per_side is not None
            else spec.commission_rate_per_side)

    def commission(price: float) -> float:
        if spec.commission_model == "percent":
            return quantity * price * pv * rate
        return quantity * config.commission_per_contract_per_side

    # A long pays a positive rate. What was due at the first open is not paid: nothing was held yet.
    paid_open = funding_open[trade_start:] * o[trade_start:]
    paid_open[0] = 0.0
    funding = -(paid_open + funding_inside[trade_start:] * o[trade_start:]) * quantity * pv
    equity = config.initial_capital - commission(entry) + quantity * (c[trade_start:] - entry) * pv + np.cumsum(funding)
    if config.close_at_end:
        out = c[-1] - slip
        equity[-1] += quantity * (out - c[-1]) * pv - commission(out)
    return pd.Series(equity, index=bars.index[trade_start:], name="buy_and_hold"), float(funding.sum())


def with_excursions(trades: list[Trade], bars: pd.DataFrame, point_value: float) -> list[Trade]:
    """Each trade with the worst and best it stood while open, in money. The candles it was held count with their
    whole range; the candle it left on only with the price it left at."""
    high, low = bars["high"].to_numpy(dtype="float64"), bars["low"].to_numpy(dtype="float64")
    out = []
    for t in trades:
        a, b = bars.index.get_indexer([pd.Timestamp(t.entry_time), pd.Timestamp(t.exit_time)])
        down = np.append(low[a:b], [t.exit_price, t.entry_price])
        up = np.append(high[a:b], [t.exit_price, t.entry_price])
        worst, best = (down.min(), up.max()) if t.direction == "long" else (up.max(), down.min())
        sign = 1 if t.direction == "long" else -1
        out.append(replace(t, mae=float(max(0.0, sign * (t.entry_price - worst)) * t.quantity * point_value),
                           mfe=float(max(0.0, sign * (best - t.entry_price)) * t.quantity * point_value)))
    return out


def splits(trades: list[Trade], bars: pd.DataFrame) -> dict[str, list[dict]]:
    close = bars["close"]
    average = close.rolling(REGIME_BARS).mean()
    groups: dict[str, dict] = {name: {} for name in ("Hour (UTC)", "Weekday", "Month", "Side", "Market when entered")}
    for t in trades:
        when = pd.Timestamp(t.entry_time)
        before = bars.index.get_loc(when) - 1     # the last candle known when the trade was entered
        if before < 0 or np.isnan(average.iloc[before]):
            regime = (2, "not enough candles to tell")
        elif close.iloc[before] >= average.iloc[before]:
            regime = (0, f"above its {REGIME_BARS}-candle average")
        else:
            regime = (1, f"below its {REGIME_BARS}-candle average")
        for name, key in (("Hour (UTC)", (when.hour, f"{when.hour:02d}:00")), ("Weekday", (when.weekday(), WEEKDAYS[when.weekday()])),
                          ("Month", (when.month, MONTHS[when.month - 1])), ("Side", (0 if t.direction == "long" else 1, t.direction)),
                          ("Market when entered", regime)):
            groups[name].setdefault(key, []).append(t.net_pnl)
    return {name: [{"group": label, "trades": len(net), "win_rate": sum(x > 0 for x in net) / len(net),
                    "net_pnl": float(sum(net)), "expectancy": float(sum(net) / len(net))}
                   for (_, label), net in sorted(found.items())]
            for name, found in groups.items()}
