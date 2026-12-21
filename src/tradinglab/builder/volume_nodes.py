"""High volume nodes (D-142): the price areas where most of the volume of the last bars traded.

The same rule as the chart's HVN indicator (frontend/src/chart/volumeNodes.ts); both are tested against
frontend/src/chart/volumeNodesGolden.json. A bar says how much was traded but not at which price, so its
volume is spread evenly between its low and high: an estimate. Causal: bar i uses bars i-count+1..i only.
"""
from __future__ import annotations

import hashlib
import math
from collections import OrderedDict
from dataclasses import dataclass

import numpy as np

ROWS = 120
PEAK_OVER_AVERAGE = 1.25   # a node's peak against the average row

AREA_SHARE = 0.75          # a node reaches while rows hold this share of the peak


_KEPT: OrderedDict[tuple, dict[str, np.ndarray]] = OrderedDict()


@dataclass(frozen=True)
class Node:
    low: float
    high: float
    peak: float
    share: float


def _nice_step(x: float) -> float:
    ten = 10.0 ** math.floor(math.log10(x))
    return next(m * ten for m in (1, 2, 5, 10) if m * ten >= x * (1 - 1e-9))


def volume_by_price(high: np.ndarray, low: np.ndarray, volume: np.ndarray) -> tuple[int, float, np.ndarray] | None:
    """(first row, row size, volume per row); row k covers (first + k) to (first + k + 1) times the size."""
    bottom, top = float(low.min()), float(high.max())
    if not top > bottom:
        return None
    step = _nice_step((top - bottom) / ROWS)
    first = math.floor(bottom / step + 1e-9)
    rows = math.floor(top / step + 1e-9) - first + 1
    a, b = np.maximum(0.0, low / step - first), np.minimum(float(rows), high / step - first)
    wide = b - a >= 1e-9
    # Volume below each row edge, as if every bar were one straight ramp from its low to its high; the difference
    # between two edges is what lies in the row. Sums over ramp starts and ends instead of bars times rows, because this runs once per bar.
    lo, hi = a[wide], b[wide]
    slope = volume[wide] / (hi - lo)
    edges = np.arange(1, rows + 1)

    def ramps(start: np.ndarray) -> np.ndarray:
        k = np.minimum(start.astype("int64"), rows)
        count = np.bincount(k, slope, rows + 1)[:rows].cumsum()
        return edges * count - np.bincount(k, slope * start, rows + 1)[:rows].cumsum()

    out = np.maximum(np.diff(ramps(lo) - ramps(hi), prepend=0.0), 0.0)
    if not wide.all():
        at = np.clip(np.floor(a[~wide] + 1e-9).astype("int64"), 0, rows - 1)
        np.add.at(out, at, volume[~wide])
    return first, step, out


def high_volume_nodes(high: np.ndarray, low: np.ndarray, volume: np.ndarray, most: int) -> list[Node]:
    """The strongest ``most`` nodes of these bars, strongest first."""
    profile = volume_by_price(high, low, volume)
    if profile is None:
        return []
    first, step, raw = profile
    total = float(raw.sum())
    if not total > 0:
        return []
    v = np.convolve(raw, (1.0, 2.0, 3.0, 2.0, 1.0))[2:-2] / 9
    n, least = len(v), PEAK_OVER_AVERAGE * total / len(v)
    left, right = np.concatenate(([0.0], v[:-1])), np.concatenate((v[1:], [0.0]))
    peaks = np.flatnonzero((v >= least) & (left <= v) & (right <= v))
    taken, out = np.zeros(n, dtype=bool), []
    for k in peaks[np.lexsort((peaks, -v[peaks]))]:
        if len(out) >= most:
            break
        if taken[k]:
            continue
        a = b = int(k)
        while a > 0 and not taken[a - 1] and v[a - 1] >= AREA_SHARE * v[k]:
            a -= 1
        while b < n - 1 and not taken[b + 1] and v[b + 1] >= AREA_SHARE * v[k]:
            b += 1
        out.append(Node((first + a) * step, (first + b + 1) * step, (first + int(k) + 0.5) * step, float(raw[a:b + 1].sum()) / total))
        taken[max(0, a - 1):b + 2] = True
    return out


def rolling_nodes(high: np.ndarray, low: np.ndarray, close: np.ndarray, volume: np.ndarray, count: int, most: int) -> dict[str, np.ndarray]:
    """Per bar, from the last ``count`` bars including itself (NaN until there are that many, or without such a node):
    strongest  busiest price of the strongest node
    above      nearest busiest price above the close
    below      nearest busiest price at or below the close
    inside     1 when the close lies inside a node, else 0"""
    # An optimisation runs the same bars again and again with other settings elsewhere: the last answers are kept.
    key = (hashlib.sha256(b"".join(np.ascontiguousarray(x).tobytes() for x in (high, low, close, volume))).hexdigest(), count, most)
    if key in _KEPT:
        _KEPT.move_to_end(key)
        return dict(_KEPT[key])
    n = len(close)
    out = {name: np.full(n, np.nan) for name in ("strongest", "above", "below", "inside")}
    for i in range(count - 1, n):
        part = slice(i - count + 1, i + 1)
        nodes = high_volume_nodes(high[part], low[part], volume[part], most)
        c = close[i]
        out["inside"][i] = float(any(x.low <= c < x.high for x in nodes))
        if not nodes:
            continue
        out["strongest"][i] = nodes[0].peak
        up, down = [x.peak for x in nodes if x.peak > c], [x.peak for x in nodes if x.peak <= c]
        if up:
            out["above"][i] = min(up)
        if down:
            out["below"][i] = max(down)
    for values in out.values():
        values.flags.writeable = False
    _KEPT[key] = out
    while len(_KEPT) > 8:
        _KEPT.popitem(last=False)
    return dict(out)
