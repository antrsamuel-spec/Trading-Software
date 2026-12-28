"""Footprint bars: traded volume per price row, split by aggressor side.

For each bar and price row:
  ask volume  bought by aggressive buyers (they lifted the ask)
  bid volume  sold by aggressive sellers (they hit the bid)
  delta       ask - bid
Per bar: totals, delta, point of control (row with the most volume) and
cumulative delta, which restarts at each trading day (UTC day for crypto).

Arithmetic is done in whole units (quantity steps and price ticks), so totals
are exact and can be compared with the exchange's own bar volume without any
rounding tolerance. POC ties go to the row closest to the bar's midpoint, then
to the lower price, so the result is always the same.
"""
from __future__ import annotations

from dataclasses import asdict, dataclass

import numpy as np
import pandas as pd

from ..contracts import ContractSpec
from ..data.errors import InvalidRequest
from ..data.schema import interval_delta
from ..sessions import classify_bars


@dataclass(frozen=True)
class Level:
    price: float      # lower edge of the row
    bid: float
    ask: float
    unknown: float
    delta: float
    total: float


@dataclass(frozen=True)
class FootprintBar:
    time: pd.Timestamp
    open: float
    high: float
    low: float
    close: float
    volume: float
    bid: float
    ask: float
    unknown: float
    delta: float
    cumulative_delta: float
    poc: float
    trades: int
    complete: bool
    exact: bool      # False: built from merged live trades (edge fills may shift; count estimated)
    levels: tuple[Level, ...]
    cumulative_from: int = 0   # epoch seconds from which cumulative_delta counts without a hole

    def to_dict(self) -> dict:
        data = asdict(self)
        data["time"] = int(self.time.value // 1_000_000_000)
        data["levels"] = [asdict(level) for level in self.levels]
        return data


def row_ticks(spec: ContractSpec, row_size: float) -> int:
    ticks = round(row_size / spec.tick_size)
    if ticks < 1 or abs(ticks * spec.tick_size - row_size) > 1e-9 * max(1.0, row_size):
        raise InvalidRequest(f"Row size {row_size} must be a whole multiple of {spec.symbol}'s tick size "
                             f"{spec.tick_size}.")
    return ticks


def build_footprint(trades: pd.DataFrame, spec: ContractSpec, interval: str, row_size: float,
                    covered_until: pd.Timestamp, approximate_from: pd.Timestamp | None = None,
                    since: pd.Timestamp | None = None, gaps: list | tuple = ()) -> list[FootprintBar]:
    if trades.empty:
        return []
    step = spec.quantity_step
    delta_t = interval_delta(interval)
    rows_per = row_ticks(spec, row_size)

    units = np.rint(trades["size"].to_numpy() / step).astype("int64")
    price_ticks = np.rint(trades["price"].to_numpy() / spec.tick_size).astype("int64")
    frame = pd.DataFrame({
        "bar": trades["ts"].dt.floor(delta_t),
        "row": np.floor_divide(price_ticks, rows_per),
        "side": trades["side"].to_numpy(),
        "units": units,
        "price_ticks": price_ticks,
        "trade_count": trades["trade_count"].to_numpy(),
    })

    def to_qty(u) -> float:
        return round(float(u) * step, 9)

    def to_price(ticks) -> float:
        return round(float(ticks) * spec.tick_size, 10)

    by_level = frame.pivot_table(index=["bar", "row"], columns="side", values="units", aggfunc="sum", fill_value=0)
    for side in ("buy", "sell", "unknown"):
        if side not in by_level.columns:
            by_level[side] = 0
    per_bar = frame.groupby("bar", sort=True).agg(
        open=("price_ticks", "first"), high=("price_ticks", "max"), low=("price_ticks", "min"),
        close=("price_ticks", "last"), trades=("trade_count", "sum"))

    day_of = classify_bars(pd.DatetimeIndex(per_bar.index), spec.session)["trading_day"]
    bars: list[FootprintBar] = []
    running, current_from = 0, None
    for bar_time, info in per_bar.iterrows():
        rows = by_level.loc[bar_time].sort_index(ascending=False)
        ask_u, bid_u, unk_u = rows["buy"].to_numpy(), rows["sell"].to_numpy(), rows["unknown"].to_numpy()
        totals = ask_u + bid_u + unk_u
        mid_ticks = (info["high"] + info["low"]) / 2.0
        row_mid = (rows.index.to_numpy() * rows_per) + (rows_per - 1) / 2.0
        order = sorted(range(len(totals)), key=lambda k: (-totals[k], abs(row_mid[k] - mid_ticks), rows.index[k]))
        poc_row = rows.index[order[0]]
        bar_delta = int(ask_u.sum() - bid_u.sum())
        # The total counts from the latest of: the start of the trading day, the start of the loaded window, the last hole.
        opened = pd.Timestamp(day_of.loc[bar_time])
        opened = opened.tz_localize("UTC") if opened.tzinfo is None else opened.tz_convert("UTC")
        starts = [opened] + ([since] if since is not None else []) + [hi for _, hi in gaps if hi <= bar_time]
        began = max(starts)
        if began != current_from:
            running, current_from = 0, began
        running += bar_delta
        levels = tuple(
            Level(to_price(row * rows_per), to_qty(b), to_qty(a), to_qty(u), to_qty(a - b), to_qty(a + b + u))
            for row, a, b, u in zip(rows.index, ask_u, bid_u, unk_u)
        )
        bars.append(FootprintBar(
            time=bar_time, open=to_price(info["open"]), high=to_price(info["high"]), low=to_price(info["low"]),
            close=to_price(info["close"]), volume=to_qty(totals.sum()), bid=to_qty(bid_u.sum()),
            ask=to_qty(ask_u.sum()), unknown=to_qty(unk_u.sum()), delta=to_qty(bar_delta),
            cumulative_delta=to_qty(running), poc=to_price(poc_row * rows_per), trades=int(info["trades"]),
            complete=bool(bar_time + delta_t <= covered_until),
            exact=approximate_from is None or bool(bar_time + delta_t <= approximate_from), levels=levels,
            cumulative_from=int(began.timestamp()),
        ))
    return bars


@dataclass(frozen=True)
class Mismatch:
    time: pd.Timestamp
    field: str
    footprint: float
    exchange: float
    exact: bool = True   # mismatches on approximate (live) bars are expected at bar edges


def compare_with_exchange_bars(bars: list[FootprintBar], klines: pd.DataFrame, spec: ContractSpec) -> tuple[int, list[Mismatch]]:
    """Check complete footprint bars against the exchange's own bars, exactly.

    Compares total volume, aggressive-buy volume (Binance's taker-buy volume),
    individual trade count, and open/high/low/close. Returns how many bars were
    compared and every mismatch.
    """
    step, tick = spec.quantity_step, spec.tick_size
    mismatches: list[Mismatch] = []
    compared = 0
    for bar in bars:
        if not bar.complete or bar.time not in klines.index:
            continue
        k = klines.loc[bar.time]
        compared += 1
        checks = [
            ("volume", round(bar.volume / step), round(float(k["volume"]) / step), bar.volume, float(k["volume"])),
            ("ask (taker buy) volume", round(bar.ask / step), round(float(k["taker_buy_volume"]) / step),
             bar.ask, float(k["taker_buy_volume"])),
            ("trade count", bar.trades, int(k["trade_count"]), bar.trades, int(k["trade_count"])),
        ] + [
            (name, round(getattr(bar, name) / tick), round(float(k[name]) / tick), getattr(bar, name), float(k[name]))
            for name in ("open", "high", "low", "close")
        ]
        for name, ours, theirs, shown_ours, shown_theirs in checks:
            if ours != theirs:
                mismatches.append(Mismatch(bar.time, name, shown_ours, shown_theirs, bar.exact))
    return compared, mismatches
