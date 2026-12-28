"""What followed after a condition came true? An event study, with every formula spelled out (D-147).

A case: at the close of candle t the condition is true and no earlier case is still running. Entry is the OPEN of candle
t+1, the exit the OPEN of candle t+1+h. The next case can be decided at candle t+h+1 at the earliest. These are exactly the
trades that a Builder strategy with this rule and a time exit makes (tests/test_events.py compares them one by one), so a
number here never means something else than the same number in a backtest.

What it is compared with: any moment (the average move of all candles of the same stretch), or the same hour of the day.
In a rising market everything is followed by a rise; only the difference says something about the condition.

How often chance does the same: the whole pattern of cases is slid along the price history, one candle at a time, all the
way round, and the average after it is measured again at every position. Positions closer than the holding time are left
out: they still catch a part of the same moves. Sliding keeps what a shuffle would destroy: cases come in bunches, large
moves come in bunches, and several markets move together. All positions at once are a circular cross-correlation, which
the Fourier transform gives exactly. With m the real average and m_s the one at position s:
    z = (m - mean of m_s) / standard deviation of m_s        p = share of positions as far from their mean as m
For the same hour of the day only slides by whole days are used.

Several markets are slid together by the same time, so ten coins that jump at the same moment count as one jump, not ten.

Split: conditions are judged on the first part (in-sample) and checked on the rest. After N rules tried, a result needs
|z| >= Phi^-1(1 - 0.025 / N) (Bonferroni), as in the signal lab.

Interval: whole days (or weeks, in a long history) of cases are drawn with replacement, 2,000 times.
Smallest effect that would usually show (80 % of the time): (needed z + 0.84) x standard deviation of m_s.
"""
from __future__ import annotations

import math
from bisect import bisect_left
from dataclasses import dataclass
from functools import cached_property

import numpy as np
import pandas as pd

from ..backtest.config import ExecutionConfig
from ..backtest.payments import AT_OPEN, INSIDE
from ..builder.spec import empty_definition, validate
from ..builder.strategy import build_data, describe_rule, operand_values, section_values
from ..contracts import ContractSpec
from .signal import forward_returns, required_t, round_trip_cost_bps

POWER_Z = 0.8416          # 80 % of the time
MIN_IN, MIN_OUT = 20, 8   # fewer cases than this say nothing
MAX_MARKETS, MAX_HOLD = 20, 1000
RESAMPLES = 2000
LIST_LENGTH = 400
COMPARE = ("any", "hour")
COUNT = ("every", "first")
DIRECTIONS = ("auto", "up", "down")


@dataclass(frozen=True)
class Loaded:
    symbol: str
    bars: pd.DataFrame
    spec: ContractSpec
    config: ExecutionConfig


def check_section(section: dict) -> dict:
    """The rules, checked like those of a Builder strategy. Raises ValueError."""
    if not isinstance(section, dict) or not section.get("rules"):
        raise ValueError("Add at least one rule to the condition.")
    try:
        return validate({**empty_definition(), "long_entry": section})["long_entry"]
    except ValueError as exc:
        raise ValueError(str(exc).replace("Long entry", "Condition")) from None


def describe_section(section: dict) -> str:
    return (" and " if section["mode"] == "all" else " or ").join(describe_rule(r) for r in section["rules"])


# ---- cases -------------------------------------------------------------------------------------------------------------
def thin(index: np.ndarray, gap: int) -> np.ndarray:
    """Keeps an index if it is at least `gap` after the last kept one: one position at a time."""
    row, out, k = index.tolist(), [], 0
    while k < len(row):
        out.append(row[k])
        k = bisect_left(row, row[k] + gap, k + 1)
    return np.array(out, dtype=np.int64)


def case_bars(on: np.ndarray, h: int, count: str = "every") -> np.ndarray:
    """Decision candles of the cases for a holding time of h candles."""
    if count == "first":
        on = on & ~np.concatenate([[False], on[:-1]])
    return thin(np.flatnonzero(on), h + 1)


def funding_bps(bars: pd.DataFrame, h: int) -> np.ndarray:
    """What a long position of the case decided at t pays while it is held, in basis points (negative: receives)."""
    n = len(bars)
    out = np.zeros(n)
    if AT_OPEN not in bars.columns or n <= h + 1:
        return out
    inside = np.concatenate([[0.0], np.cumsum(bars[INSIDE].to_numpy(dtype="float64"))])      # [k]: sum over candles 0..k-1
    at_open = np.concatenate([[0.0], np.cumsum(bars[AT_OPEN].to_numpy(dtype="float64"))])
    t = np.arange(n - 1 - h)
    # Held from the open of t+1 to the open of t+1+h: everything inside t+1..t+h, and what falls due at the opens of t+2..t+1+h.
    out[: n - 1 - h] = (inside[t + 1 + h] - inside[t + 1]) + (at_open[t + 2 + h] - at_open[t + 2])
    return out * 1e4


# ---- sliding the pattern along the history -----------------------------------------------------------------------------------
def slide_sums(cases: np.ndarray, values: np.ndarray) -> np.ndarray:
    """[s]: sum of values[(i + s) mod n] over all cases i, for every s at once."""
    n = len(values)
    return np.fft.irfft(np.conj(np.fft.rfft(cases)) * np.fft.rfft(values), n)


@dataclass(frozen=True)
class Chance:
    """The average after the cases where they really were, and at every other position of the pattern."""
    real: float
    luck: np.ndarray       # per position; NaN where too few cases met a price

    @cached_property
    def known(self) -> np.ndarray:
        return self.luck[np.isfinite(self.luck)]

    @cached_property
    def center(self) -> float:
        return float(self.known.mean())

    @cached_property
    def sd(self) -> float:
        return float(self.known.std())

    @property
    def z(self) -> float | None:
        return (self.real - self.center) / self.sd if self.sd > 0 else None

    @property
    def p(self) -> float:
        far = np.abs(self.known - self.center) >= abs(self.real - self.center) - 1e-9
        return float((far.sum() + 1) / (len(far) + 1))        # the real position counts as one of them, so never 0


def slide(cases: list[np.ndarray], values: list[np.ndarray], step: int = 1, near: int = 0) -> Chance | None:
    """`cases`, `values`: one array per market on the same candles; NaN = no value there.

    Positions closer than `near` candles to the real one are left out: they still catch a part of the same moves."""
    total = count = 0.0
    for c, v in zip(cases, values):
        ok = np.isfinite(v)
        m = (c & ok).astype("float64")
        total = total + slide_sums(m, np.where(ok, v, 0.0))
        count = count + slide_sums(m, ok.astype("float64"))
    real, n = float(count[0]), len(total)
    if real < 0.5:
        return None
    at = np.arange(step, n, step)
    at = at[(at > near) & (at < n - near)]
    if len(at) < 20:
        return None
    with np.errstate(divide="ignore", invalid="ignore"):
        luck = np.where(count[at] >= max(0.5, 0.5 * real), total[at] / count[at], np.nan)
    return Chance(float(total[0] / count[0]), luck) if np.isfinite(luck).any() else None


def interval(values: np.ndarray, blocks: np.ndarray, seed: int = 7) -> tuple[float | None, float | None]:
    """95 % interval of the average, drawing whole blocks of time."""
    labels, where = np.unique(blocks, return_inverse=True)
    k = len(labels)
    if k < 5:
        return None, None
    sums, counts = np.bincount(where, values, k), np.bincount(where, minlength=k).astype("float64")
    draw = np.random.default_rng(seed).integers(0, k, size=(RESAMPLES, k))
    low, high = np.percentile(sums[draw].sum(axis=1) / counts[draw].sum(axis=1), [2.5, 97.5])
    return float(low), float(high)


# ---- the markets on one common row of candles ----------------------------------------------------------------------------------
class Board:
    """All markets of a study on the same candles, so that one slide moves them together. use() sets the condition."""

    def __init__(self, loaded: list[Loaded], compare: str = "any", oos_fraction: float = 0.3):
        if not loaded:
            raise ValueError("Choose at least one market.")
        self.markets, self.compare = loaded, compare
        grid = pd.DatetimeIndex(loaded[0].bars.index)
        for m in loaded[1:]:
            grid = grid.union(pd.DatetimeIndex(m.bars.index))
        self.grid = grid.as_unit("ns")
        self.n = len(self.grid)
        if self.n < 200:
            raise ValueError(f"Only {self.n} candles: choose a longer period.")
        self.cut = int(self.n * (1 - oos_fraction))
        self.at = [self.grid.get_indexer(pd.DatetimeIndex(m.bars.index).as_unit("ns")) for m in loaded]
        self.data, self.cache = [build_data(m.bars, m.spec) for m in loaded], [{} for _ in loaded]
        self.on: list[np.ndarray] = []
        self.ready: list[int] = []
        self.cost = [round_trip_cost_bps(m.spec, m.config, float(np.nanmedian(m.bars["close"]))) for m in loaded]
        zone = loaded[0].spec.session.timezone if loaded[0].spec.roll is not None else "UTC"
        self.zone = zone
        self.local = self.grid.tz_convert(zone)
        self.hour = (self.local.hour * 60 + self.local.minute).to_numpy()
        days = pd.Series(1, index=self.local.normalize()).groupby(level=0).size()
        self.per_day = max(1, int(days.median()))
        span = (self.grid[-1] - self.grid[0]).days
        self.block = ((self.grid.asi8 // 86_400_000_000_000) // (7 if span > 180 else 1))
        self._returns: dict[int, list[np.ndarray]] = {}
        self._funding: dict[int, list[np.ndarray]] = {}

    def use(self, section: dict) -> "Board":
        with np.errstate(divide="ignore", invalid="ignore"):
            self.on = [section_values(section, d, c, empty=False) for d, c in zip(self.data, self.cache)]
        self.ready = [self._ready(section, d, c) for d, c in zip(self.data, self.cache)]
        return self

    @staticmethod
    def _ready(section: dict, data, cache: dict) -> int:
        """First candle at which every number of the condition exists: before it the condition could not be true."""
        first = 0
        for rule in section["rules"]:
            for side in ("left", "right", "right2"):
                op = rule.get(side)
                if op and op["kind"] == "indicator":
                    ok = np.isfinite(operand_values(op, data, cache))
                    if not ok.any():
                        raise ValueError(f"{describe_rule({'left': op, 'op': 'rising'}).split(' rising')[0]} has no value in this period; "
                                         "choose a longer period or a shorter setting.")
                    first = max(first, int(np.argmax(ok)))
        return first

    def spread(self, k: int, values: np.ndarray, fill=np.nan) -> np.ndarray:
        """Values of market k, put on the common row of candles."""
        if len(self.markets) == 1:
            return values
        out = np.full(self.n, fill, dtype=values.dtype if fill is False else "float64")
        out[self.at[k]] = values
        return out

    def returns(self, h: int) -> list[np.ndarray]:
        """Move over the h candles after each candle, in basis points."""
        if h not in self._returns:
            self._returns[h] = [self.spread(k, forward_returns(m.bars["open"].to_numpy(dtype="float64"), h)) for k, m in enumerate(self.markets)]
        return self._returns[h]

    def known(self, h: int, a: int, b: int) -> list[np.ndarray]:
        """The moves of a stretch, NaN where the condition had no numbers yet, or where the outcome lies beyond the stretch."""
        out = []
        for k, r in enumerate(self.returns(h)):
            part = r[a:b].copy()
            part[: max(0, int(self.at[k][self.ready[k]]) - a)] = np.nan
            if b < self.n:
                part[max(0, len(part) - h - 1):] = np.nan
            out.append(part)
        return out

    def funding(self, h: int) -> list[np.ndarray]:
        if h not in self._funding:
            self._funding[h] = [self.spread(k, funding_bps(m.bars, h), 0.0) for k, m in enumerate(self.markets)]
        return self._funding[h]

    def cases(self, h: int, count: str) -> list[np.ndarray]:
        """Per market: True at every decision candle of a case."""
        out = []
        for k in range(len(self.markets)):
            row = np.zeros(len(self.on[k]), dtype=bool)
            row[case_bars(self.on[k], h, count)] = True
            out.append(self.spread(k, row, False))
        return out

    def expected(self, part: np.ndarray, a: int, b: int) -> np.ndarray:
        """What any moment (or the same time of day) of the stretch a..b was followed by. `part`: the moves of that stretch."""
        ok = np.isfinite(part)
        if not ok.any():
            return np.full(b - a, np.nan)
        if self.compare == "any":
            return np.full(b - a, part[ok].mean())
        hours = self.hour[a:b]
        mean = pd.Series(part[ok]).groupby(hours[ok]).mean()
        return pd.Series(hours).map(mean).to_numpy(dtype="float64")

    def stretch(self, name: str) -> tuple[int, int]:
        return {"in_sample": (0, self.cut), "out_of_sample": (self.cut, self.n), "all": (0, self.n)}[name]

    def step(self, a: int, b: int) -> int:
        """By how many candles the pattern is slid at a time: whole days when the same time of day is compared."""
        return 1 if self.compare == "any" or (b - a) // self.per_day < 40 else self.per_day


def _mean(x: np.ndarray) -> float | None:
    return float(x.mean()) if len(x) else None


def measure(board: Board, h: int, count: str, name: str, cases: list[np.ndarray], funding: list[np.ndarray], full: bool = True, near: int | None = None) -> tuple[dict, Chance | None]:
    """Everything about one stretch of the history (first part, unseen part, or all of it) at one holding time."""
    a, b = board.stretch(name)
    returns = board.known(h, a, b)
    marks = [c[a:b] for c in cases]
    away = [r - board.expected(r, a, b) for r in returns]
    chance = slide(marks, away, board.step(a, b), h + 1 if near is None else near)
    picked = [m & np.isfinite(r) for m, r in zip(marks, returns)]
    moves = np.concatenate([r[p] for r, p in zip(returns, picked)])
    diffs = np.concatenate([d[p] for d, p in zip(away, picked)])
    paid = np.concatenate([f[a:b][p] for f, p in zip(funding, picked)])
    costs = np.concatenate([np.full(int(p.sum()), c) for p, c in zip(picked, board.cost)])
    every = np.concatenate([r[np.isfinite(r)] for r in returns])
    row = {"count": len(moves), "mean_bps": _mean(moves), "median_bps": float(np.median(moves)) if len(moves) else None,
           "up_share": _mean(moves > 0), "any_bps": _mean(every), "any_up_share": _mean(every > 0), "diff_bps": _mean(diffs),
           "z": chance.z if chance else None, "p": chance.p if chance and len(moves) else None,
           "sd_bps": float(moves.std(ddof=1)) if len(moves) > 1 else None,
           "funding_bps": _mean(paid), "cost_bps": _mean(costs) if len(costs) else float(np.mean(board.cost))}
    if full:
        blocks = np.concatenate([board.block[a:b][p] for p in picked])
        row["low_bps"], row["high_bps"] = interval(diffs, blocks) if len(diffs) else (None, None)
        row["blocks"] = int(len(np.unique(blocks)))
    return row, chance


def net(row: dict, sign: int) -> float | None:
    """Average result of a case after costs and funding, in the direction of the trade."""
    return None if row["mean_bps"] is None else sign * (row["mean_bps"] - row["funding_bps"]) - row["cost_bps"]


def verdict(row: dict, sign: int, needed: float, chosen: int) -> dict:
    first, rest = row["in_sample"], row["out_of_sample"]
    if first["count"] < MIN_IN or rest["count"] < MIN_OUT:
        return {"level": "few", "text": f"Only {first['count']} cases in the first part and {rest['count']} in the unseen part. At least {MIN_IN} and {MIN_OUT} are "
                                        "needed before a number means anything: take a longer period, more markets or a condition that is true more often."}
    z = first["z"] or 0.0
    significant = abs(z) >= needed and first["p"] is not None and first["p"] <= 0.05
    same = rest["diff_bps"] is not None and np.sign(rest["diff_bps"]) == np.sign(first["diff_bps"]) and rest["diff_bps"] != 0
    earned = rest["net_bps"] is not None and rest["net_bps"] > 0
    if significant and chosen and np.sign(first["diff_bps"]) != chosen:
        return {"level": "opposite", "text": "The difference is larger than chance usually makes it, but in the other direction than the one you chose."}
    if significant and same and earned:
        return {"level": "promising", "text": "Larger than chance usually makes it, the same direction in the unseen part, and there it paid for its costs. "
                                              "That is a reason to test it harder (other markets, other years, neighbouring settings), not proof."}
    if significant and same:
        return {"level": "too_small", "text": "Larger than chance usually makes it and the same direction in the unseen part, but there it did not pay for its costs. It cannot be traded on "
                                              "its own; it can still be a reason to wait or to prefer one side."}
    if significant:
        return {"level": "unstable", "text": "Larger than chance usually makes it in the first part, but the unseen part went the other way: found by searching, or the market has changed."}
    return {"level": "noise", "text": f"Chance does this often enough: |z| = {abs(z):.2f} in the first part, {needed:.2f} would be needed after the number of rules you have tried."}


# ---- the pictures around it -----------------------------------------------------------------------------------------------------
def holds_around(h: int) -> list[int]:
    return sorted({min(MAX_HOLD, max(1, round(h * f))) for f in (0.125, 0.25, 0.5, 1, 2, 4)})


def path(board: Board, cases: list[np.ndarray], h: int, points: int = 90) -> dict:
    """Average way of the price around the entry, with the middle half and the middle 80 % of the cases."""
    before, after = min(max(h, 12), 200), min(3 * h, 600)
    step = max(1, math.ceil((before + after) / points))
    offsets = np.arange(-(before // step), after // step + 1) * step
    if h % step:
        offsets = np.unique(np.append(offsets, h))
    rows, base, weight = [], np.zeros(len(offsets)), np.zeros(len(offsets))
    for k, m in enumerate(board.markets):
        opens = m.bars["open"].to_numpy(dtype="float64")
        entry = np.flatnonzero(cases[k][board.at[k]] if len(board.markets) > 1 else cases[k]) + 1
        entry = entry[entry < len(opens)]
        where = entry[:, None] + offsets[None, :]
        ok = (where >= 0) & (where < len(opens))
        rows.append(np.where(ok, opens[np.clip(where, 0, len(opens) - 1)] / opens[entry][:, None] - 1.0, np.nan))
        for j, o in enumerate(offsets.tolist()):
            moves = opens[max(o, 0):len(opens) + min(o, 0)] / opens[max(-o, 0):len(opens) - max(o, 0)] - 1.0 if abs(o) < len(opens) else np.array([])
            base[j] += moves.sum()
            weight[j] += len(moves)
    table = np.vstack(rows) * 1e4
    if not len(table):
        return {"offsets": [], "mean": [], "low": [], "high": [], "q10": [], "q90": [], "any": []}
    filled = np.isfinite(table).sum(axis=0) > 0
    offsets, table = offsets[filled], table[:, filled]
    q10, low, high, q90 = np.nanpercentile(table, [10, 25, 75, 90], axis=0)
    usual = (base / np.maximum(weight, 1) * 1e4)[filled]
    return {"offsets": offsets.tolist(), "mean": np.nanmean(table, axis=0).tolist(), "low": low.tolist(), "high": high.tolist(),
            "q10": q10.tolist(), "q90": q90.tolist(), "any": usual.tolist()}


def excursions(board: Board, cases: list[np.ndarray], h: int, sign: int) -> list[dict]:
    """Per case and market: how far it ran for and against the position while it was held, in basis points."""
    out = []
    for k, m in enumerate(board.markets):
        mark = cases[k][board.at[k]] if len(board.markets) > 1 else cases[k]
        opens, highs, lows = (m.bars[c].to_numpy(dtype="float64") for c in ("open", "high", "low"))
        entry = np.flatnonzero(mark) + 1
        done = entry[entry + h < len(opens)]
        best = worst = np.array([])
        if len(done):
            where = done[:, None] + np.arange(h)[None, :]
            top, bottom = highs[where].max(axis=1) / opens[done] - 1.0, lows[where].min(axis=1) / opens[done] - 1.0
            best, worst = (top, bottom) if sign > 0 else (-bottom, -top)
        out.append({"entry": entry, "done": done, "best": best * 1e4, "worst": np.minimum(worst, 0.0) * 1e4})
    return out


def _quantiles(x: np.ndarray) -> dict | None:
    return {f"q{q}": float(np.percentile(x, q)) for q in (10, 25, 50, 75, 90)} if len(x) else None


def _pretty_step(value: float) -> float:
    """A round number near the value: 137 -> 140, 0.034 -> 0.034."""
    if value <= 0:
        return 0.0
    size = 10 ** (math.floor(math.log10(value)) - 1)
    return round(value / size) * size


def stops(result: np.ndarray, worst: np.ndarray, cost: np.ndarray) -> list[dict]:
    """What a fixed stop would have changed: once the case ran that far against the position, its result is the stop."""
    rows, seen = [], set()
    for q in (25, 50, 75, 90):
        level = _pretty_step(float(np.percentile(-worst, q)))
        if level <= 0 or level in seen:
            continue
        seen.add(level)
        hit = -worst >= level
        rows.append({"stop_bps": level, "hit_share": float(hit.mean()), "net_bps": float(np.where(hit, -level - cost, result).mean())})
    return sorted(rows, key=lambda r: r["stop_bps"])


def histogram(values: np.ndarray, every: np.ndarray, bins: int = 31) -> dict:
    """Share of the cases and share of all moments by size of the move."""
    low, high = np.percentile(np.concatenate([values, every]), [1, 99])
    reach = max(abs(low), abs(high), 1e-6)
    edges = np.linspace(-reach, reach, bins + 1)
    share = lambda x: (np.histogram(np.clip(x, -reach, reach), edges)[0] / max(len(x), 1)).tolist()  # noqa: E731
    return {"edges": edges.tolist(), "cases": share(values), "any": share(every)}


def _group(name: str, labels: np.ndarray, order: list, moves: np.ndarray, diffs: np.ndarray, sign: int) -> dict:
    rows = []
    for label in order:
        m = labels == label
        if not m.any():
            continue
        d = diffs[m]
        off = 1.96 * d.std(ddof=1) / math.sqrt(len(d)) if len(d) > 1 else None
        rows.append({"label": str(label), "count": int(m.sum()), "mean_bps": float(moves[m].mean()), "diff_bps": float(d.mean()), "range_bps": off,
                     "won_share": float((moves[m] * sign > 0).mean())})
    return {"name": name, "rows": rows}


def _volatility(close: np.ndarray, length: int) -> np.ndarray:
    change = np.diff(np.log(close), prepend=np.nan)
    return pd.Series(change).rolling(length, min_periods=length).std().to_numpy()


def forward(board: Board, h: int, cases: list[np.ndarray], funding: list[np.ndarray], sign: int, since: pd.Timestamp) -> dict:
    """What came after a rule was locked (D-156): only cases decided on candles later than `since`, in the direction fixed
    then, against any moment of that same later time, so that a market that rose or fell since does not count for the rule."""
    a, n = int(board.grid.searchsorted(since, side="right")), board.n
    listed, moves, diffs, results, blocks, running = [], [], [], [], [], 0
    returns = board.known(h, a, n) if a < n else []
    for k, (m, r) in enumerate(zip(board.markets, returns)):
        mark = cases[k][a:n] & np.isfinite(r)
        rows = a + np.flatnonzero(mark)
        move, paid = r[mark], funding[k][a:n][mark]
        moves.append(move)
        diffs.append((r - board.expected(r, a, n))[mark])
        results.append(sign * (move - paid) - board.cost[k])
        blocks.append(board.block[rows])
        entries = np.searchsorted(board.at[k], rows) + 1
        listed += [{"market": m.symbol, "time": pd.Timestamp(m.bars.index[e]).isoformat(), "price": float(m.bars["open"].iloc[e]),
                    "move_bps": float(x), "net_bps": float(y)} for e, x, y in zip(entries.tolist(), move.tolist(), results[-1].tolist())]
    for k, m in enumerate(board.markets):       # decided after the lock, entered, not ended
        own = cases[k][board.at[k]] if len(board.markets) > 1 else cases[k]
        entry = np.flatnonzero(own) + 1
        running += sum(1 for e in entry.tolist() if e < len(m.bars) <= e + h and board.grid[int(board.at[k][e - 1])] > since)
    move, diff, result, block = (np.concatenate(x) if x else np.array([]) for x in (moves, diffs, results, blocks))
    low, high = interval(diff, block) if len(diff) else (None, None)
    listed.sort(key=lambda c: c["time"])
    return {"since": since.isoformat(), "candles": max(0, n - a), "count": len(move), "running": running,
            "mean_bps": _mean(move), "any_bps": _mean(np.concatenate([r[np.isfinite(r)] for r in returns])) if returns and any(np.isfinite(r).any() for r in returns) else None,
            "diff_bps": _mean(diff), "low_bps": low, "high_bps": high, "net_bps": _mean(result), "right_share": _mean(move * sign > 0), "cases": listed[-100:]}


def study(loaded: list[Loaded], section: dict, hold: int, *, direction: str = "auto", compare: str = "any", count: str = "every",
          oos_fraction: float = 0.3, trials: int = 1, since: str | None = None) -> dict:
    if not 1 <= hold <= MAX_HOLD:
        raise ValueError(f"The holding time must be a whole number of candles from 1 to {MAX_HOLD}.")
    if direction not in DIRECTIONS or compare not in COMPARE or count not in COUNT:
        raise ValueError("Unknown setting.")
    if not 0.1 <= oos_fraction <= 0.5:
        raise ValueError("the unseen share must be between 10% and 50%")
    if len(loaded) > MAX_MARKETS:
        raise ValueError(f"At most {MAX_MARKETS} markets at once.")
    locked = None
    if since is not None:
        if direction == "auto":
            raise ValueError("A locked test keeps the direction it was locked with: up or down.")
        try:
            locked = pd.Timestamp(since)
        except ValueError:
            raise ValueError("The date of the lock is not a date.") from None
        if pd.isna(locked):
            raise ValueError("The date of the lock is not a date.")
        locked = locked.tz_localize("UTC") if locked.tzinfo is None else locked.tz_convert("UTC")
    section = check_section(section)
    board = Board(loaded, compare, oos_fraction).use(section)
    needed = required_t(trials)

    rows, chance_main, sign = [], None, {"up": 1, "down": -1}.get(direction, 0)
    chosen = sign
    order = [hold] + [h for h in holds_around(hold) if h != hold and h < board.n // 4]
    kept: dict[int, tuple] = {}
    for h in order:                                   # the chosen holding time first: it decides the direction
        cases, funding = board.cases(h, count), board.funding(h)
        row = {"hold": h}
        for name in ("in_sample", "out_of_sample", "all"):
            row[name], chance = measure(board, h, count, name, cases, funding, full=h == hold)
            if h == hold and name == "in_sample":
                chance_main = chance
        if h == hold:
            kept[h] = (cases, funding)
            if not sign:
                sign = 1 if (row["in_sample"]["diff_bps"] or 0) >= 0 else -1
        for name in ("in_sample", "out_of_sample", "all"):
            row[name]["net_bps"] = net(row[name], sign)
        rows.append(row)
    main = rows[0]
    cases, funding = kept[hold]
    rows.sort(key=lambda r: r["hold"])

    # Case by case.
    runs = excursions(board, cases, hold, sign)
    table = []
    for k, (m, run) in enumerate(zip(board.markets, runs)):
        opens, close = m.bars["open"].to_numpy(dtype="float64"), m.bars["close"].to_numpy(dtype="float64")
        stamps = pd.DatetimeIndex(m.bars.index).as_unit("ns").asi8
        paid = funding_bps(m.bars, hold)
        average = pd.Series(close).rolling(200, min_periods=200).mean().to_numpy()
        vol = _volatility(close, 24)
        first = vol[: max(1, int(len(vol) * (1 - oos_fraction)))]
        edges = np.nanpercentile(first, [100 / 3, 200 / 3]) if np.isfinite(first).any() else np.array([np.nan, np.nan])
        ready = board.ready[k]
        for j, e in enumerate(run["done"].tolist()):
            t = e - 1
            if t < ready:
                continue
            move = (opens[e + hold] / opens[e] - 1.0) * 1e4
            table.append({"market": m.symbol, "row": int(board.at[k][t]), "time": int(stamps[e]), "price": float(opens[e]), "move": move, "net": sign * (move - paid[t]) - board.cost[k],
                          "best": float(run["best"][j]), "worst": float(run["worst"][j]), "cost": board.cost[k],
                          "trend": "none" if not np.isfinite(average[t]) else "above" if close[t] > average[t] else "below",
                          "vol": "none" if not np.isfinite(vol[t]) or not np.isfinite(edges[0]) else "calm" if vol[t] <= edges[0] else "wild" if vol[t] > edges[1] else "usual"})
    table.sort(key=lambda c: c["time"])
    open_now = sorted(({"market": m.symbol, "time": pd.Timestamp(m.bars.index[e]).isoformat(), "price": float(m.bars["open"].iloc[e])}
                       for k, (m, run) in enumerate(zip(board.markets, runs)) for e in run["entry"].tolist() if e + hold >= len(m.bars) > e), key=lambda c: c["time"])

    moves, nets = np.array([c["move"] for c in table]), np.array([c["net"] for c in table])
    best, worst = np.array([c["best"] for c in table]), np.array([c["worst"] for c in table])
    costs = np.array([c["cost"] for c in table])
    place = np.array([c["row"] for c in table], dtype=np.int64)
    names = np.array([c["market"] for c in table])
    whole = board.known(hold, 0, board.n)
    expected = {m.symbol: board.expected(whole[k], 0, board.n) for k, m in enumerate(board.markets)}
    diffs = moves - np.array([expected[c["market"]][c["row"]] for c in table]) if table else np.array([])
    every = np.concatenate([r[np.isfinite(r)] for r in whole])
    groups = []
    if table:
        when = board.local[place]
        days = (board.grid[-1] - board.grid[0]).days
        period = [str(y) for y in when.year] if days > 540 else [f"{y} Q{q}" for y, q in zip(when.year, when.quarter)] if days > 200 else [f"{y}-{mo:02d}" for y, mo in zip(when.year, when.month)]
        parts = [("Period", np.array(period), sorted(set(period))),
                 ("Trend", np.array([{"above": "above its 200-candle average", "below": "below its 200-candle average", "none": "none"}[c["trend"]] for c in table]),
                  ["above its 200-candle average", "below its 200-candle average"]),
                 ("Size of the swings", np.array([c["vol"] for c in table]), ["calm", "usual", "wild"]),
                 ("Weekday", np.array([d[:3] for d in when.day_name()]), ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"])]
        if board.per_day > 1:
            block = (when.hour // 4) * 4
            parts.append((f"Time of day ({'UTC' if board.zone == 'UTC' else board.zone.split('/')[-1].replace('_', ' ')})", np.array([f"{b:02d}-{b + 4:02d}" for b in block]), [f"{b:02d}-{b + 4:02d}" for b in range(0, 24, 4)]))
        if len(loaded) > 1:
            parts.append(("Market", names, [m.symbol for m in loaded]))
        groups = [_group(name, labels, labels_in_order, moves, diffs, sign) for name, labels, labels_in_order in parts]

    ranked = np.sort(nets)
    drop = max(1, math.ceil(len(ranked) * 0.05)) if len(ranked) else 0
    won = nets > 0
    years = max((board.grid[-1] - board.grid[0]).total_seconds() / (365.25 * 86_400), 1e-9)
    seen = max(board.cut / board.n * years, 1e-9)
    detectable = (needed + POWER_Z) * chance_main.sd if chance_main and chance_main.sd > 0 else None
    cost = float(np.mean(board.cost))
    to_beat = main["in_sample"]["count"] * (detectable / cost) ** 2 if detectable and cost > 0 else None
    spread = None
    if chance_main and chance_main.sd > 0:
        away, real = chance_main.known - chance_main.center, chance_main.real - chance_main.center
        reach = max(float(np.percentile(np.abs(away), 99.7)), abs(real)) * 1.08
        shares, edges = np.histogram(np.clip(away, -reach, reach), np.linspace(-reach, reach, 42))
        spread = {"edges": edges.tolist(), "shares": (shares / len(away)).tolist(), "real": real, "positions": int(len(away))}
    state = []
    for k, m in enumerate(board.markets):
        on = board.on[k]
        since = None
        if len(on) and on[-1]:
            off = np.flatnonzero(~on)
            since = pd.Timestamp(m.bars.index[int(off[-1]) + 1 if len(off) else 0]).isoformat()
        state.append({"market": m.symbol, "on": bool(len(on) and on[-1]), "since": since, "at": pd.Timestamp(m.bars.index[-1]).isoformat(), "share": float(on[board.ready[k]:].mean())})
    return {
        "condition": describe_section(section), "section": section, "markets": [m.symbol for m in loaded], "bars": board.n, "bars_all": int(sum(len(m.bars) for m in loaded)),
        "window": {"start": board.grid[0].isoformat(), "end": board.grid[-1].isoformat(), "split": board.grid[board.cut].isoformat()},
        "hold": hold, "count": count, "compare": compare, "chosen": direction, "direction": "up" if sign > 0 else "down",
        "trials": trials, "required_z": needed, "cost_bps": cost, "per_year": len(table) / years,
        "main": main, "holds": rows, "verdict": verdict(main, sign, needed, chosen),
        "chance": spread, "outcomes": histogram(moves, every) if len(moves) else None,
        "path": path(board, cases, hold), "groups": groups,
        "power": {"detectable_bps": detectable, "cases_for_cost": to_beat, "years_for_cost": to_beat / (main["in_sample"]["count"] / seen) if to_beat and main["in_sample"]["count"] else None},
        "outliers": {"dropped": drop, "net_bps": float(ranked[:-drop].mean()) if len(ranked) > drop else None, "net_all_bps": _mean(nets), "won_share": _mean(won)},
        "excursions": {"best": _quantiles(best), "worst": _quantiles(worst), "winners_worst": _quantiles(worst[won]), "losers_best": _quantiles(best[~won]),
                       "stops": stops(nets, worst, costs)} if len(nets) >= 5 else None,
        "cases": [{"market": c["market"], "time": pd.Timestamp(c["time"], tz="UTC").isoformat(), "price": c["price"], "move_bps": c["move"], "net_bps": c["net"], "best_bps": c["best"], "worst_bps": c["worst"],
                   "unseen": bool(c["row"] >= board.cut)} for c in table[-LIST_LENGTH:]],
        "cases_total": len(table), "running": open_now, "now": state,
        "forward": None if locked is None else forward(board, hold, cases, funding, sign, locked),
    }
