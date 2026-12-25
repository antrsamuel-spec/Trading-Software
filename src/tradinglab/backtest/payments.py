"""What a perpetual contract pays or costs while it is held: funding, and dividends (D-146).

A perpetual never expires, so the exchange lets one side pay the other every few hours: with a rate above zero those who
are long pay those who are short. On contracts on shares a dividend is booked the same way, once, as a special payment
that shorts make to longs, because the price falls by about that amount. A test without these payments is wrong by the
funding of the whole time in the market, and sees a loss for longs on every dividend day that nobody had.

The payments become two columns of the candles, so that every cut of the data (training, test, truncated copies) keeps
its own ones:
  pay_open    sum of the rates paid at the very moment the candle opens: due from whoever held the position before it
  pay_inside  sum of the rates paid later inside the candle: due from the position held after the orders at its open
"""
from __future__ import annotations

import numpy as np
import pandas as pd

AT_OPEN, INSIDE = "pay_open", "pay_inside"


def attach_payments(bars: pd.DataFrame, delta: pd.Timedelta, rates: pd.Series) -> pd.DataFrame:
    """`rates`: moment of the payment -> rate (0.0001 = longs pay 0.01 % of the position's value)."""
    out = bars.copy()
    at, inside = np.zeros(len(bars)), np.zeros(len(bars))
    if len(rates) and len(bars):
        # The exchange stamps a payment up to a few seconds late; it belongs to the full minute.
        times, values = rates.index.as_unit("ns").floor("min"), rates.to_numpy(dtype="float64")
        row = bars.index.searchsorted(times, side="right") - 1
        ok = (row >= 0) & np.isfinite(values)
        row, times, values = row[ok], times[ok], values[ok]
        # A payment during a gap in the candles belongs to the last candle before it: the position was held.
        exact = np.asarray(bars.index[row] == times)
        in_range = exact | np.asarray(times < bars.index[row] + delta) | (row < len(bars) - 1)
        np.add.at(at, row[exact], values[exact])
        np.add.at(inside, row[~exact & in_range], values[~exact & in_range])
    out[AT_OPEN], out[INSIDE] = at, inside
    return out
