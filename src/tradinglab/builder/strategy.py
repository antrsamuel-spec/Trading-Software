"""Turns a builder definition into a Strategy the engine can run.

Indicators are computed once, in prepare(), from the bars the engine is about to
run (D-066). That is safe only because every catalogue indicator is causal,
which tests/test_builder.py checks for each one, and because every builder
backtest also runs the look-ahead check (truncated and mirrored data) and
reports the result.

Each bar, on_bar() reads the precomputed rule results at the current bar only.
"""
from __future__ import annotations

import numpy as np
import pandas as pd

from ..backtest.context import ORDERFLOW_COLUMNS, Context
from ..backtest.orders import BUY, SELL, Order, market, stop
from ..backtest.strategy import Param, Strategy
from ..sessions import classify_bars
from .indicators import Data, compute, rma, true_range
from .spec import CATALOGUE, OPERATORS, SECTIONS, apply_overrides, digest, tunables, uses_alt, uses_cot, uses_markets, uses_money, uses_orderflow, uses_spot, validate


def build_data(bars: pd.DataFrame, contract) -> Data:
    index = pd.DatetimeIndex(bars.index)
    day = classify_bars(index, contract.session)["trading_day"].to_numpy() if contract is not None else None
    tz = contract.session.timezone if contract is not None else "UTC"
    of = {c: bars[c].to_numpy(dtype="float64") for c in ORDERFLOW_COLUMNS if c in bars.columns}
    alt = {c: bars[c].to_numpy(dtype="float64") for c in bars.columns if c.startswith("alt_")}
    others = {c[len("other:"):]: bars[c].to_numpy(dtype="float64") for c in bars.columns if c.startswith("other:")}
    cot = {c[len("cot:"):]: bars[c].to_numpy(dtype="float64") for c in bars.columns if c.startswith("cot:")}
    spot = {c[len("spot:"):]: bars[c].to_numpy(dtype="float64") for c in bars.columns if c.startswith("spot:")}
    money = {c[len("money:"):]: bars[c].to_numpy(dtype="float64") for c in bars.columns if c.startswith("money:")}
    return Data(index, *(bars[c].to_numpy(dtype="float64", copy=True) for c in ("open", "high", "low", "close", "volume")),
                timezone=tz, trading_day=day, orderflow=of, alt=alt, home=contract.session.home if contract is not None else None, others=others, cot=cot, spot=spot, money=money)


def operand_values(op: dict, data: Data, cache: dict) -> np.ndarray:
    n = len(data.close)
    if op["kind"] == "value":
        return np.full(n, float(op["value"]))
    ind = CATALOGUE[op["id"]]
    key = (op["id"], tuple(sorted(op.get("params", {}).items())))
    if key not in cache:
        cache[key] = compute(op["id"], data, op.get("params", {}))
    values = cache[key][op.get("output", ind.outputs[0])]
    k = int(op.get("offset", 0))
    if k:
        shifted = np.full(n, np.nan)
        shifted[k:] = values[: n - k]
        values = shifted
    return values * float(op.get("mult", 1.0))


def rule_values(rule: dict, data: Data, cache: dict) -> np.ndarray:
    """Boolean per bar. Any NaN operand (warm-up) makes the rule false on that bar."""
    left = operand_values(rule["left"], data, cache)
    op = rule["op"]
    with np.errstate(invalid="ignore"):
        if op in ("rising", "falling"):
            n = int(rule.get("bars", 3))
            steps = np.diff(left, prepend=np.nan)
            good = (steps > 0) if op == "rising" else (steps < 0)
            run = pd.Series(good.astype(float)).rolling(n, min_periods=n).sum().to_numpy()
            return run == n
        right = operand_values(rule["right"], data, cache)
        valid = ~np.isnan(left) & ~np.isnan(right)
        if op == "gt":
            out = left > right
        elif op == "ge":
            out = left >= right
        elif op == "lt":
            out = left < right
        elif op == "le":
            out = left <= right
        elif op == "eq":
            out = np.isclose(left, right, rtol=0, atol=1e-9)
        elif op == "ne":
            out = ~np.isclose(left, right, rtol=0, atol=1e-9)
        elif op in ("cross_above", "cross_below"):
            pl, pr = np.roll(left, 1), np.roll(right, 1)
            pl[0] = pr[0] = np.nan
            valid &= ~np.isnan(pl) & ~np.isnan(pr)
            out = (pl <= pr) & (left > right) if op == "cross_above" else (pl >= pr) & (left < right)
        else:
            upper = operand_values(rule["right2"], data, cache)
            lo, hi = np.minimum(right, upper), np.maximum(right, upper)
            valid &= ~np.isnan(upper)
            inside = (left >= lo) & (left <= hi)
            out = inside if op == "between" else ~inside
        return out & valid


def section_values(section: dict, data: Data, cache: dict, empty: bool) -> np.ndarray:
    rules = section["rules"]
    if not rules:
        return np.full(len(data.close), empty)
    results = np.vstack([rule_values(r, data, cache) for r in rules])
    return results.all(axis=0) if section["mode"] == "all" else results.any(axis=0)


def describe_rule(rule: dict) -> str:
    def name(op):
        if op is None:
            return "?"
        if op["kind"] == "value":
            return f"{op['value']:g}"
        ind = CATALOGUE[op["id"]]
        params = ",".join(f"{v}" for v in op.get("params", {}).values())
        out = op.get("output", ind.outputs[0])
        text = ind.id.upper() + (f"({params})" if params else "") + ("" if out == "value" else f".{out}")
        if op.get("offset"):
            text += f"[{op['offset']} ago]"
        if op.get("mult", 1.0) != 1.0:
            text += f"x{op['mult']:g}"
        return text
    op = rule["op"]
    if op in ("rising", "falling"):
        return f"{name(rule['left'])} {op} {rule.get('bars', 3)} bars"
    if op in ("between", "outside"):
        return f"{name(rule['left'])} {op} {name(rule['right'])} and {name(rule['right2'])}"
    return f"{name(rule['left'])} {OPERATORS[op]} {name(rule['right'])}"


class BuilderStrategy(Strategy):
    """Base for strategies made in the builder; make_builder_class() creates one class per saved definition."""

    definition: dict = {}
    slug: str = ""

    def __init__(self, **params):
        super().__init__(**params)
        changed = {k: v for k, v in self.params.items() if v != self._defaults()[k]}
        self.defn = apply_overrides(self.definition, changed) if changed else self.definition
        self.spec_digest = digest(self.defn)
        self._ready = False

    @classmethod
    def _defaults(cls) -> dict:
        return {p.name: (int(p.default) if p.kind == "int" else float(p.default)) for p in cls.parameters}

    def prepare(self, bars: pd.DataFrame, contract) -> None:
        data = build_data(bars, contract)
        cache: dict = {}
        self.filters = section_values(self.defn["filters"], data, cache, empty=True)
        self.long_entry = section_values(self.defn["long_entry"], data, cache, empty=False)
        self.short_entry = section_values(self.defn["short_entry"], data, cache, empty=False)
        self.long_exit = section_values(self.defn["long_exit"], data, cache, empty=False)
        self.short_exit = section_values(self.defn["short_exit"], data, cache, empty=False)
        trailing = self.defn["exits"]["trailing"]
        self.trail_atr = rma(true_range(data), trailing["atr_period"]) if trailing["mode"] == "atr" else None
        self.days = data.trading_day
        self._ready = True
        self._entries_today, self._day = 0, None
        self._extreme: float | None = None
        self._last_position = 0

    def _trail_distance(self, i: int, price: float) -> float | None:
        t = self.defn["exits"]["trailing"]
        if t["mode"] == "points":
            return t["value"]
        if t["mode"] == "percent":
            return price * t["value"] / 100
        if t["mode"] == "atr":
            atr = self.trail_atr[i]
            return None if np.isnan(atr) else atr * t["value"]
        return None

    def on_bar(self, ctx: Context) -> list[Order]:
        if not self._ready:
            raise RuntimeError("builder strategy used without prepare(); run it through the engine")
        i = ctx.index
        pos = ctx.position
        qty = self.defn["limits"]["quantity"]
        orders: list[Order] = []
        day = self.days[i] if self.days is not None else None
        if day != self._day:
            self._day, self._entries_today = day, 0

        # Trailing stop: track the best price since entry, re-place the stop each bar.
        if pos == 0:
            self._extreme = None
        elif self._last_position == 0 or np.sign(pos) != np.sign(self._last_position):
            self._extreme = ctx.bars.high[-1] if pos > 0 else ctx.bars.low[-1]
        elif pos > 0:
            self._extreme = max(self._extreme, ctx.bars.high[-1])
        else:
            self._extreme = min(self._extreme, ctx.bars.low[-1])
        self._last_position = pos

        if pos > 0 and self.long_exit[i]:
            return [market(SELL, pos, reduce_only=True, tag="exit rule")]
        if pos < 0 and self.short_exit[i]:
            return [market(BUY, -pos, reduce_only=True, tag="exit rule")]

        want = 0
        if self.filters[i]:
            if self.long_entry[i] and not self.short_entry[i]:
                want = 1
            elif self.short_entry[i] and not self.long_entry[i]:
                want = -1
        limit = self.defn["limits"]["max_entries_per_day"]
        can_enter = not limit or self._entries_today < limit
        reverse_ok = self.defn["exits"]["opposite_signal"]
        if want and can_enter and (pos == 0 or (np.sign(pos) != want and reverse_ok)):
            change = want * qty - pos
            self._entries_today += 1
            return [market(BUY if change > 0 else SELL, abs(change), tag="long entry" if want > 0 else "short entry")]

        if pos != 0 and self._extreme is not None:
            dist = self._trail_distance(i, ctx.bars.close[-1])
            if dist:
                level = self._extreme - dist if pos > 0 else self._extreme + dist
                orders.append(stop(SELL if pos > 0 else BUY, abs(pos), level, reduce_only=True, tag="trailing stop"))
        return orders


def make_builder_class(slug: str, definition: dict) -> type[BuilderStrategy]:
    defn = validate(definition)
    params = tuple(Param(t["name"], t["kind"], t["value"], t["minimum"], t["maximum"], t["description"]) for t in tunables(defn))
    return type(f"Builder_{slug}", (BuilderStrategy,), {
        "name": f"builder:{slug}", "label": f"{defn['name']} (builder)", "slug": slug,
        "description": defn["description"] or "Made in the strategy builder. Not a recommendation; no claim of profitability.",
        "parameters": params, "definition": defn, "needs_orderflow": uses_orderflow(defn), "needs_alt": uses_alt(defn), "needs_markets": uses_markets(defn), "needs_cot": uses_cot(defn), "needs_spot": uses_spot(defn), "needs_money": uses_money(defn),
        "describe": classmethod(lambda cls: {**BuilderStrategy.describe.__func__(cls), "risk": defn["risk"]}),
    })
