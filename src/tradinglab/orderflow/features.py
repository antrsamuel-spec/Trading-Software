"""Per-bar order-flow numbers for backtests, computed from exact footprint bars.

Columns added next to open/high/low/close/volume:
  buy_volume   volume from aggressive buyers (traded at the ask)
  sell_volume  volume from aggressive sellers (traded at the bid)
  delta        buy_volume - sell_volume
  cum_delta    running delta, restarting each trading day (UTC day for crypto)
  poc          lower edge of the row with the most volume (point of control)
  buy_stack    longest run of adjacent rows with a BUY imbalance
  sell_stack   longest run of adjacent rows with a SELL imbalance

Imbalances are diagonal, as on most footprint tools: a row has a buy imbalance
when its ask volume is at least IMBALANCE_RATIO x the bid volume one row LOWER
(buyers lifted that price much harder than sellers hit the price below), and a
sell imbalance when its bid volume is at least the ratio x the ask volume one
row HIGHER. A missing or empty opposite row counts as zero, so any volume
beats it. Rows with no trades break a run.
"""
from __future__ import annotations

from datetime import date, datetime, timedelta, timezone

import numpy as np
import pandas as pd

from ..contracts import ContractSpec
from ..data.errors import InvalidRequest
from .footprint import FootprintBar, build_footprint, row_ticks

IMBALANCE_RATIO = 3.0
ORDERFLOW_COLUMNS = ("buy_volume", "sell_volume", "delta", "cum_delta", "poc", "buy_stack", "sell_stack")
MAX_ORDERFLOW_DAYS = 14


def _longest_run(flags: list[bool]) -> int:
    best = run = 0
    for flag in flags:
        run = run + 1 if flag else 0
        best = max(best, run)
    return best


def stacked_imbalances(bar: FootprintBar, row_size: float, ratio: float = IMBALANCE_RATIO) -> tuple[int, int]:
    """(longest buy-imbalance run, longest sell-imbalance run) in one footprint bar."""
    if not bar.levels:
        return 0, 0
    step = row_size
    by_row = {round(level.price / step): level for level in bar.levels}
    rows = range(min(by_row), max(by_row) + 1)
    buys, sells = [], []
    for r in rows:
        level = by_row.get(r)
        if level is None:
            buys.append(False); sells.append(False)
            continue
        below, above = by_row.get(r - 1), by_row.get(r + 1)
        bid_below = below.bid if below else 0.0
        ask_above = above.ask if above else 0.0
        buys.append(level.ask > 0 and level.ask >= ratio * bid_below and r != rows[0])
        sells.append(level.bid > 0 and level.bid >= ratio * ask_above and r != rows[-1])
    return _longest_run(buys), _longest_run(sells)


def features_frame(bars: list[FootprintBar], row_size: float) -> pd.DataFrame:
    """Canonical bars (UTC index, OHLCV) plus ORDERFLOW_COLUMNS. Only complete, exact bars are kept."""
    keep = [b for b in bars if b.complete and b.exact]
    records = []
    for b in keep:
        buy_stack, sell_stack = stacked_imbalances(b, row_size)
        records.append({"time": b.time, "open": b.open, "high": b.high, "low": b.low, "close": b.close,
                        "volume": b.volume, "buy_volume": b.ask, "sell_volume": b.bid, "delta": b.delta,
                        "cum_delta": b.cumulative_delta, "poc": b.poc,
                        "buy_stack": float(buy_stack), "sell_stack": float(sell_stack)})
    if not records:
        return pd.DataFrame(columns=["open", "high", "low", "close", "volume", *ORDERFLOW_COLUMNS],
                            index=pd.DatetimeIndex([], tz="UTC", name="time"))
    return pd.DataFrame.from_records(records).set_index("time")


def orderflow_days(today: date, days: int) -> list[date]:
    """The ``days`` most recent COMPLETE UTC days (yesterday backwards), oldest first."""
    if not 1 <= days <= MAX_ORDERFLOW_DAYS:
        raise InvalidRequest(f"Order-flow backtests use 1 to {MAX_ORDERFLOW_DAYS} whole past days "
                             f"(each day is a large download of every trade); got {days}.")
    return [today - timedelta(days=k) for k in range(days, 0, -1)]


def load_orderflow_bars(trade_service, spec: ContractSpec, interval: str, days: list[date],
                        row_size: float | None = None) -> tuple[pd.DataFrame, list[str]]:
    """Exact order-flow bars for whole past days, built one day at a time to keep memory low."""
    size = row_size or spec.footprint_row_size
    if size is None:
        raise InvalidRequest(f"{spec.symbol} has no footprint row size configured.")
    row_ticks(spec, size)
    frames, warnings = [], []
    for day in days:
        start = datetime(day.year, day.month, day.day, tzinfo=timezone.utc)
        end = start + timedelta(days=1)
        result = trade_service.get_trades(spec, start, end)
        warnings.extend(result.warnings)
        bars = build_footprint(result.trades, spec, interval, size, pd.Timestamp(result.covered_until))
        frame = features_frame(bars, size)
        dropped = len(bars) - len(frame)
        if dropped:
            warnings.append(f"{day}: {dropped} bar(s) were not built from the exact daily file and were left out.")
        frames.append(frame)
    out = pd.concat(frames).sort_index() if frames else features_frame([], size)
    return out[~out.index.duplicated(keep="first")], warnings
