"""What a strategy is allowed to see: only bars up to and including the current one.

Each price column is wrapped in a SeriesView of length i+1 (i = current bar):
  * close[-1] is the current bar; indexing past it raises IndexError;
  * slicing returns a COPY, so no NumPy object handed to a strategy points at
    the engine's full arrays. (A plain NumPy slice would: its `.base` holds
    every bar, future ones included. See F-015.)
  * writing raises ValueError.

Python cannot stop deliberate cheating, such as a strategy reading a copy of
the data it captured elsewhere. backtest/lookahead.py catches leaks through
the data the engine provides; external data has to be ruled out by review.
"""
from __future__ import annotations

import operator
from dataclasses import dataclass, field
from typing import Any

import numpy as np


class SeriesView:
    """Read-only window onto the first ``length`` values of a column."""

    __slots__ = ("_data", "_length")

    def __init__(self, data: np.ndarray, length: int):
        object.__setattr__(self, "_data", data)
        object.__setattr__(self, "_length", length)

    def __len__(self) -> int:
        return self._length

    def __getitem__(self, key):
        if isinstance(key, slice):
            start, stop, step = key.indices(self._length)
            return self._data[start:stop:step].copy()
        index = operator.index(key)
        if index < 0:
            index += self._length
        if not 0 <= index < self._length:
            raise IndexError(f"bar {key} is not visible: only {self._length} bars exist at this point")
        return self._data[index].item()

    def __setitem__(self, key, value) -> None:
        raise ValueError("bar data is read-only")

    def __setattr__(self, name: str, value: Any) -> None:
        raise AttributeError("bar data is read-only")

    def __iter__(self):
        return iter(self.to_numpy())

    def __array__(self, dtype=None, copy=None):
        out = self.to_numpy()
        return out if dtype is None else out.astype(dtype)

    def to_numpy(self) -> np.ndarray:
        return self._data[: self._length].copy()


BASE_COLUMNS = ("time", "open", "high", "low", "close", "volume")
# Present only in order-flow backtests (see orderflow/features.py).
ORDERFLOW_COLUMNS = ("buy_volume", "sell_volume", "delta", "cum_delta", "poc", "buy_stack", "sell_stack",
                     "edge_sell", "edge_buy", "held_sell", "held_buy")


class BarView:
    """Bars 0..current. Columns: time (UTC ns), open, high, low, close, volume, and in
    order-flow backtests also buy_volume, sell_volume, delta, cum_delta, poc, buy_stack, sell_stack
    and the parts of absorption (edge_sell, edge_buy, held_sell, held_buy)."""

    __slots__ = BASE_COLUMNS + ORDERFLOW_COLUMNS + ("has_orderflow",)

    def __init__(self, arrays: dict[str, np.ndarray], length: int):
        for name in BASE_COLUMNS + ORDERFLOW_COLUMNS:
            if name not in arrays:
                if name in BASE_COLUMNS:
                    raise ValueError(f"BarView needs column {name}")
                continue
            if arrays[name].flags.writeable:
                raise ValueError("BarView requires read-only arrays")
            object.__setattr__(self, name, SeriesView(arrays[name], length))
        object.__setattr__(self, "has_orderflow", all(name in arrays for name in ORDERFLOW_COLUMNS))

    def __getattr__(self, name: str):
        if name in ORDERFLOW_COLUMNS:
            raise AttributeError(f"'{name}' is order-flow data, available only for symbols with trade data "
                                 "(BTC, ETH) in an order-flow backtest")
        raise AttributeError(name)

    def __setattr__(self, name: str, value: Any) -> None:
        raise AttributeError("BarView is read-only")

    def __len__(self) -> int:
        return len(self.close)


@dataclass(frozen=True)
class Context:
    bars: BarView
    position: int                 # signed contracts: +long, -short, 0 flat
    average_price: float | None   # of the open position
    protective_stop: float | None
    equity: float                 # mark-to-market at the current close
    params: dict = field(default_factory=dict)

    @property
    def index(self) -> int:
        """Position of the current bar in the run (0-based)."""
        return len(self.bars) - 1
