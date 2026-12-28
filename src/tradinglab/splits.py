"""Stock splits (D-146): older prices converted, so that a split does not look like a crash.

Binance multiplies the open positions and divides the price at a split, but leaves its old candles and trades as they
were. Everything read from there passes through this module on its way out of the cache: prices before a split are
multiplied by old/new, sizes by new/old, amounts of money stay the same. The cache keeps the raw values, so a split that
becomes known later corrects old data too.

Known splits are in config/splits.toml. A later one is recognised in the candles: the contract trades around the clock, so
a price that differs by a usual split ratio between one candle's close and the next one's open, after five-minute candles
without a single trade, is a split and nothing else. The same rule in TypeScript: frontend/src/live/splits.ts.
"""
from __future__ import annotations

import math
import tomllib
from dataclasses import dataclass
from pathlib import Path
from typing import Callable

import numpy as np
import pandas as pd

from .settings import CONFIG_DIR

PRICES = ("open", "high", "low", "close")
# Shares after the split for one before; the same ratios upside down for a reverse split.
RATIOS = (1.5, 2, 2.5, 3, 4, 5, 6, 7, 8, 9, 10, 12, 15, 20, 25, 30, 40, 50, 60, 75, 80, 100)
SMALLEST_GAP = 1.4     # smaller steps between two candles are not taken for a split
TOLERANCE = 0.15       # the price may have moved by this share during the pause


@dataclass(frozen=True)
class Split:
    symbol: str
    at: pd.Timestamp        # first trade at the new price
    new: float
    old: float
    source: str = ""
    found: bool = False     # recognised in the candles, not in the table

    @property
    def factor(self) -> float:
        """Prices before the split are multiplied by this."""
        return self.old / self.new

    def to_dict(self) -> dict:
        return {"symbol": self.symbol, "time": int(self.at.timestamp()), "new": self.new, "old": self.old, "found": self.found}


def load_splits(path: Path = CONFIG_DIR / "splits.toml") -> tuple[dict[str, tuple[Split, ...]], pd.Timestamp]:
    with path.open("rb") as handle:
        data = tomllib.load(handle)
    out: dict[str, list[Split]] = {}
    for row in data.get("split", []):
        s = Split(row["symbol"], pd.Timestamp(row["at"]).tz_convert("UTC").as_unit("ns"), float(row["new"]), float(row["old"]), row["source"])
        if not (s.new > 0 and s.old > 0 and s.new != s.old):
            raise ValueError(f"splits.toml: {s.symbol} needs two different positive numbers of shares")
        out.setdefault(s.symbol, []).append(s)
    return {k: tuple(sorted(v, key=lambda s: s.at)) for k, v in out.items()}, pd.Timestamp(data["checked_until"], tz="UTC") + pd.Timedelta(days=1)


class SplitBook:
    """The splits of every contract: the table, and what was recognised since."""

    def __init__(self, known: dict[str, tuple[Split, ...]] | None = None, checked_until: pd.Timestamp | None = None):
        if known is None:
            known, checked_until = load_splits()
        self._known = dict(known)
        self.checked_until = checked_until if checked_until is not None else pd.Timestamp(0, tz="UTC")

    def of(self, symbol: str) -> tuple[Split, ...]:
        return self._known.get(symbol, ())

    def all(self) -> list[Split]:
        return sorted((s for v in self._known.values() for s in v), key=lambda s: s.at)

    def look(self, symbol: str, bars: pd.DataFrame, finer: Callable[[pd.Timestamp, pd.Timestamp], pd.DataFrame] | None = None) -> Split | None:
        """Recognises a split after the date of the table and remembers it. `finer` loads five-minute candles of a short
        time: a pause of 100 minutes need not leave an hour without a trade."""
        bars = bars[bars.index >= self.checked_until]
        steps = _steps(bars)
        if not len(steps):
            return None
        found = find_split(symbol, bars)
        if found is None and finer is not None:
            at = int(steps[-1])
            found = find_split(symbol, finer(bars.index[at], bars.index[min(at + 2, len(bars) - 1)] + pd.Timedelta(hours=1)))
        if found is None or any(abs(s.at - found.at) < pd.Timedelta(days=1) for s in self.of(symbol)):
            return None
        self._known[symbol] = tuple(sorted((*self.of(symbol), found), key=lambda s: s.at))
        return found


def nearest_ratio(jump: float) -> tuple[float, float] | None:
    """(new, old) for a price that is `jump` times the price before, or None if no usual split fits."""
    if not jump > 0 or max(jump, 1 / jump) < SMALLEST_GAP:
        return None
    size = max(jump, 1 / jump)
    ratio = min(RATIOS, key=lambda r: abs(math.log(size / r)))
    if abs(size / ratio - 1) > TOLERANCE:
        return None
    return (1.0, float(ratio)) if jump > 1 else (float(ratio), 1.0)


def _steps(bars: pd.DataFrame) -> np.ndarray:
    """Positions of candles after which the price starts somewhere else entirely."""
    if len(bars) < 2:
        return np.array([], dtype="int64")
    with np.errstate(divide="ignore", invalid="ignore"):
        jump = bars["open"].to_numpy(dtype="float64")[1:] / bars["close"].to_numpy(dtype="float64")[:-1]
        return np.flatnonzero(np.maximum(jump, 1 / jump) >= SMALLEST_GAP)


def find_split(symbol: str, bars: pd.DataFrame) -> Split | None:
    """The last split inside these candles: a step between two of them, after one without a trade."""
    for i in _steps(bars)[::-1]:
        ratio = nearest_ratio(float(bars["open"].iloc[i + 1] / bars["close"].iloc[i]))
        if ratio and bars["volume"].iloc[i] == 0 and bars["volume"].iloc[i + 1] > 0:
            return Split(symbol, bars.index[i + 1], *ratio, source="recognised in the candles", found=True)
    return None


def factors(ends: pd.DatetimeIndex, splits: tuple[Split, ...]) -> np.ndarray:
    """For each moment what a price of then is multiplied by. A candle counts with its end: one that ends before the first
    trade at the new price is old; one that contains it holds only new trades, because trading was paused before."""
    out = np.ones(len(ends))
    for s in splits:
        out[np.asarray(ends <= s.at)] *= s.factor
    return out


def adjust_bars(bars: pd.DataFrame, delta: pd.Timedelta, splits: tuple[Split, ...]) -> pd.DataFrame:
    """Candles with one scale of prices; the same object if nothing has to change."""
    if not splits or bars.empty or bars.index[0] + delta > splits[-1].at:
        return bars
    f = factors(bars.index + delta, splits)
    out = bars.copy()
    for column in PRICES:
        out[column] = out[column].to_numpy(dtype="float64") * f
    out["volume"] = out["volume"].to_numpy(dtype="float64") / f
    return out


def adjust_trades(trades: pd.DataFrame, splits: tuple[Split, ...], price: str = "price", size: str = "size") -> pd.DataFrame:
    """Single trades (column "ts"): a trade at the moment of the first new price is new."""
    if not splits or trades.empty or trades["ts"].iloc[0] >= splits[-1].at:
        return trades
    f = np.ones(len(trades))
    for s in splits:
        f[(trades["ts"] < s.at).to_numpy()] *= s.factor
    out = trades.copy()
    out[price] = out[price].to_numpy(dtype="float64") * f
    out[size] = out[size].to_numpy(dtype="float64") / f
    return out


def adjust_sizes(frame: pd.DataFrame, column: str, splits: tuple[Split, ...]) -> pd.DataFrame:
    """Numbers of contracts indexed by the time they were known (open interest)."""
    if not splits or frame.empty or column not in frame or frame.index[0] > splits[-1].at:
        return frame
    out = frame.copy()
    out[column] = out[column].to_numpy(dtype="float64") / factors(out.index, splits)
    return out


def split_note(s: Split) -> str:
    n = lambda v: f"{v:g}"  # noqa: E731
    return (f"{s.symbol} had a share split on {s.at:%Y-%m-%d} ({n(s.new)} new for {n(s.old)} old"
            f"{', recognised in the candles' if s.found else ''}): prices and sizes before it are converted, so they differ from the exchange's own old numbers.")


_shared: SplitBook | None = None


def split_book() -> SplitBook:
    global _shared
    if _shared is None:
        _shared = SplitBook()
    return _shared
