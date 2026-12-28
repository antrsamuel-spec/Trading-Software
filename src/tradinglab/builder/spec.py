"""Builder strategy definitions: the JSON format, its validation, and optimisable parameters.

A definition has seven stages:
  filters      when trading is allowed at all (all rules must hold, or any)
  long_entry   when to buy           (empty: never long)
  short_entry  when to sell short    (empty: never short)
  long_exit    when to close a long  (in addition to stops, targets and time exits)
  short_exit   when to close a short
  exits        trailing stop, and whether an opposite entry signal reverses the position
  risk         stop, target, sizing, time exit and daily loss limit (the shared risk layer)
  limits       quantity and maximum entries per day

A rule compares two operands: "left  <operator>  right". An operand is an
indicator output (with parameters, "bars ago" offset and a multiplier) or a
plain number. Every number in a definition can be varied by the optimizer
through a flattened name such as "le1.left.period" (long entry, rule 1).
"""
from __future__ import annotations

import copy
import hashlib
import json

from ..backtest.risk import RiskConfig
from .indicators import CATALOGUE, MARKET_NAME, SOURCES

SECTIONS = {"filters": "f", "long_entry": "le", "short_entry": "se", "long_exit": "lx", "short_exit": "sx"}
SECTION_LABELS = {"filters": "When to trade (filters)", "long_entry": "Long entry", "short_entry": "Short entry",
                  "long_exit": "Long exit rules", "short_exit": "Short exit rules"}
OPERATORS = {
    "gt": "is above", "ge": "is at or above", "lt": "is below", "le": "is at or below", "eq": "equals", "ne": "does not equal",
    "cross_above": "crosses above", "cross_below": "crosses below", "between": "is between", "outside": "is outside",
    "rising": "has risen for N bars", "falling": "has fallen for N bars",
}
NEEDS_RIGHT = {"gt", "ge", "lt", "le", "eq", "ne", "cross_above", "cross_below", "between", "outside"}
NEEDS_RIGHT2 = {"between", "outside"}
NEEDS_BARS = {"rising", "falling"}
TRAIL_MODES = ("none", "atr", "points", "percent")
MAX_RULES = 50
VALUE_LIMIT = 1e12


def empty_definition(name: str = "New strategy") -> dict:
    return {
        "name": name,
        "description": "",
        "filters": {"mode": "all", "rules": []},
        "long_entry": {"mode": "all", "rules": []},
        "short_entry": {"mode": "all", "rules": []},
        "long_exit": {"mode": "any", "rules": []},
        "short_exit": {"mode": "any", "rules": []},
        "exits": {"opposite_signal": True, "trailing": {"mode": "none", "value": 3.0, "atr_period": 14}},
        "risk": RiskConfig().to_dict(),
        "limits": {"quantity": 1, "max_entries_per_day": 0},
    }


def _check_operand(op: dict, where: str) -> None:
    if not isinstance(op, dict):
        raise ValueError(f"{where}: missing")
    kind = op.get("kind")
    if kind == "value":
        value = op.get("value")
        if not isinstance(value, (int, float)) or abs(value) > VALUE_LIMIT:
            raise ValueError(f"{where}: needs a number")
        return
    if kind != "indicator":
        raise ValueError(f"{where}: kind must be 'indicator' or 'value'")
    ind = CATALOGUE.get(op.get("id", ""))
    if ind is None:
        raise ValueError(f"{where}: unknown indicator {op.get('id')!r}")
    if op.get("output", ind.outputs[0]) not in ind.outputs:
        raise ValueError(f"{where}: {ind.label} has outputs {', '.join(ind.outputs)}")
    params = op.get("params", {})
    for p in ind.params:
        if p.name not in params:
            continue
        v = params[p.name]
        if p.kind == "source":
            if v not in SOURCES:
                raise ValueError(f"{where}: {ind.label} source must be one of {', '.join(SOURCES)}")
        elif p.kind == "market":
            if not isinstance(v, str) or not MARKET_NAME.fullmatch(v):
                raise ValueError(f"{where}: {ind.label} needs the name of a market, for example BTC")
        elif not isinstance(v, (int, float)) or not p.minimum <= v <= p.maximum:
            raise ValueError(f"{where}: {ind.label} {p.name} must be between {p.minimum:g} and {p.maximum:g}")
        elif p.kind == "int" and float(v) != int(v):
            raise ValueError(f"{where}: {ind.label} {p.name} must be a whole number")
    unknown = set(params) - {p.name for p in ind.params}
    if unknown:
        raise ValueError(f"{where}: {ind.label} has no setting(s) {sorted(unknown)}")
    offset = op.get("offset", 0)
    if not isinstance(offset, int) or not 0 <= offset <= 500:
        raise ValueError(f"{where}: 'bars ago' must be a whole number from 0 to 500")
    mult = op.get("mult", 1.0)
    if not isinstance(mult, (int, float)) or abs(mult) > 1e6:
        raise ValueError(f"{where}: multiplier must be a number")


def validate(defn: dict) -> dict:
    """Return a complete, checked copy (missing parts filled with defaults). Raises ValueError."""
    if not isinstance(defn, dict):
        raise ValueError("a strategy definition must be an object")
    out = empty_definition(str(defn.get("name") or "Unnamed strategy"))
    out["description"] = str(defn.get("description", ""))[:2000]
    for section in SECTIONS:
        raw = defn.get(section, out[section])
        mode = raw.get("mode", out[section]["mode"])
        if mode not in ("all", "any"):
            raise ValueError(f"{SECTION_LABELS[section]}: mode must be 'all' or 'any'")
        rules = raw.get("rules", [])
        if len(rules) > MAX_RULES:
            raise ValueError(f"{SECTION_LABELS[section]}: at most {MAX_RULES} rules")
        for n, rule in enumerate(rules, 1):
            where = f"{SECTION_LABELS[section]}, rule {n}"
            op = rule.get("op")
            if op not in OPERATORS:
                raise ValueError(f"{where}: unknown operator {op!r}")
            _check_operand(rule.get("left"), f"{where}, left side")
            if op in NEEDS_RIGHT:
                _check_operand(rule.get("right"), f"{where}, right side")
            if op in NEEDS_RIGHT2:
                _check_operand(rule.get("right2"), f"{where}, upper bound")
            if op in NEEDS_BARS:
                bars = rule.get("bars", 3)
                if not isinstance(bars, int) or not 1 <= bars <= 500:
                    raise ValueError(f"{where}: N bars must be a whole number from 1 to 500")
        out[section] = {"mode": mode, "rules": copy.deepcopy(rules)}
    if not out["long_entry"]["rules"] and not out["short_entry"]["rules"]:
        raise ValueError("Add at least one long or short entry rule.")
    exits = defn.get("exits", out["exits"])
    trailing = {**out["exits"]["trailing"], **exits.get("trailing", {})}
    if trailing["mode"] not in TRAIL_MODES:
        raise ValueError(f"trailing stop mode must be one of {', '.join(TRAIL_MODES)}")
    if trailing["mode"] != "none" and not trailing["value"] > 0:
        raise ValueError("trailing stop distance must be positive")
    if not 1 <= int(trailing["atr_period"]) <= 500:
        raise ValueError("trailing stop ATR period must be 1 to 500")
    out["exits"] = {"opposite_signal": bool(exits.get("opposite_signal", True)), "trailing": trailing}
    out["risk"] = RiskConfig(**{**out["risk"], **defn.get("risk", {})}).to_dict()  # RiskConfig validates
    limits = {**out["limits"], **defn.get("limits", {})}
    if not isinstance(limits["quantity"], int) or not 1 <= limits["quantity"] <= 1000:
        raise ValueError("quantity must be a whole number from 1 to 1000")
    if not isinstance(limits["max_entries_per_day"], int) or not 0 <= limits["max_entries_per_day"] <= 1000:
        raise ValueError("maximum entries per day must be 0 (no limit) to 1000")
    out["limits"] = limits
    return out


def digest(defn: dict) -> str:
    return hashlib.sha256(json.dumps(defn, sort_keys=True).encode()).hexdigest()


def uses_alt(defn: dict) -> frozenset[str]:
    """The positioning sources a definition needs (empty: none)."""
    return frozenset(src for section in SECTIONS for rule in defn[section]["rules"]
                     for op in (rule.get("left"), rule.get("right"), rule.get("right2"))
                     if op and op.get("kind") == "indicator" for src in CATALOGUE[op["id"]].alt)


def _named(defn: dict, flag: str) -> frozenset[str]:
    return frozenset(str(op.get("params", {}).get("market", "BTC")) for section in SECTIONS for rule in defn[section]["rules"]
                     for op in (rule.get("left"), rule.get("right"), rule.get("right2"))
                     if op and op.get("kind") == "indicator" and getattr(CATALOGUE[op["id"]], flag))


def uses_markets(defn: dict) -> frozenset[str]:
    """The further markets a definition looks at (D-150)."""
    return _named(defn, "other")


def uses_cot(defn: dict) -> frozenset[str]:
    """The markets whose CFTC report a definition looks at (D-151)."""
    return _named(defn, "cot")


def uses_spot(defn: dict) -> bool:
    """Whether a definition looks at the spot market (D-152)."""
    return any(op and op.get("kind") == "indicator" and CATALOGUE[op["id"]].spot for section in SECTIONS
               for rule in defn[section]["rules"] for op in (rule.get("left"), rule.get("right"), rule.get("right2")))


def uses_money(defn: dict) -> frozenset[str]:
    """The outside figures a definition looks at: "liquidity", "fear", "wiki:BTC" (D-153 to D-155)."""
    found = set()
    for section in SECTIONS:
        for rule in defn[section]["rules"]:
            for op in (rule.get("left"), rule.get("right"), rule.get("right2")):
                if op and op.get("kind") == "indicator" and CATALOGUE[op["id"]].money:
                    kind = CATALOGUE[op["id"]].money
                    found.add(f"wiki:{op.get('params', {}).get('market', 'BTC')}" if kind == "wiki" else kind)
    return frozenset(found)


def uses_orderflow(defn: dict) -> bool:
    for section in SECTIONS:
        for rule in defn[section]["rules"]:
            for side in ("left", "right", "right2"):
                op = rule.get(side)
                if op and op.get("kind") == "indicator" and CATALOGUE[op["id"]].orderflow:
                    return True
    return False


# ---- optimisable parameters -----------------------------------------------------------------
def tunables(defn: dict) -> list[dict]:
    """Every number in the definition: name, kind, current value, range, and a readable description."""
    out = []
    for section, code in SECTIONS.items():
        for n, rule in enumerate(defn[section]["rules"], 1):
            for side in ("left", "right", "right2"):
                op = rule.get(side)
                if not op or (side != "left" and rule["op"] not in NEEDS_RIGHT) or (side == "right2" and rule["op"] not in NEEDS_RIGHT2):
                    continue
                base = f"{code}{n}.{side}"
                where = f"{SECTION_LABELS[section]} rule {n}, {side}"
                if op["kind"] == "value":
                    out.append({"name": base, "kind": "float", "value": float(op["value"]), "minimum": -VALUE_LIMIT,
                                "maximum": VALUE_LIMIT, "description": f"{where}: number"})
                    continue
                ind = CATALOGUE[op["id"]]
                for p in ind.params:
                    if p.kind in ("source", "market"):
                        continue
                    out.append({"name": f"{base}.{p.name}", "kind": p.kind, "value": float(op.get("params", {}).get(p.name, p.default)),
                                "minimum": p.minimum, "maximum": p.maximum, "description": f"{where}: {ind.label} {p.name}"})
                if op.get("mult", 1.0) != 1.0:
                    out.append({"name": f"{base}.mult", "kind": "float", "value": float(op["mult"]), "minimum": -1e6,
                                "maximum": 1e6, "description": f"{where}: multiplier"})
            if rule["op"] in NEEDS_BARS:
                out.append({"name": f"{code}{n}.bars", "kind": "int", "value": float(rule.get("bars", 3)), "minimum": 1,
                            "maximum": 500, "description": f"{SECTION_LABELS[section]} rule {n}: N bars"})
    trailing = defn["exits"]["trailing"]
    if trailing["mode"] != "none":
        out.append({"name": "trail.value", "kind": "float", "value": float(trailing["value"]), "minimum": 1e-9,
                    "maximum": 1e9, "description": f"Trailing stop distance ({trailing['mode']})"})
        if trailing["mode"] == "atr":
            out.append({"name": "trail.atr_period", "kind": "int", "value": float(trailing["atr_period"]), "minimum": 1,
                        "maximum": 500, "description": "Trailing stop ATR period"})
    out.append({"name": "quantity", "kind": "int", "value": float(defn["limits"]["quantity"]), "minimum": 1,
                "maximum": 1000, "description": "Position size"})
    return out


def apply_overrides(defn: dict, params: dict) -> dict:
    """A copy of the definition with flattened parameter values applied."""
    out = copy.deepcopy(defn)
    codes = {v: k for k, v in SECTIONS.items()}
    for name, value in params.items():
        if name == "quantity":
            out["limits"]["quantity"] = int(value)
            continue
        if name.startswith("trail."):
            key = name.split(".", 1)[1]
            out["exits"]["trailing"][key] = int(value) if key == "atr_period" else float(value)
            continue
        head, *rest = name.split(".")
        code = head.rstrip("0123456789")
        section = codes.get(code)
        if section is None or not head[len(code):].isdigit():
            raise ValueError(f"unknown setting {name!r}")
        rules = out[section]["rules"]
        n = int(head[len(code):])
        if not 1 <= n <= len(rules):
            raise ValueError(f"unknown setting {name!r}")
        rule = rules[n - 1]
        if rest == ["bars"]:
            rule["bars"] = int(value)
            continue
        if not rest or rest[0] not in ("left", "right", "right2") or rule.get(rest[0]) is None:
            raise ValueError(f"unknown setting {name!r}")
        op = rule[rest[0]]
        if len(rest) == 1:
            if op["kind"] != "value":
                raise ValueError(f"{name!r} is an indicator; vary one of its settings instead")
            op["value"] = float(value)
        elif rest[1] == "mult":
            op["mult"] = float(value)
        else:
            ind = CATALOGUE[op["id"]]
            p = next((x for x in ind.params if x.name == rest[1]), None)
            if p is None or p.kind in ("source", "market"):
                raise ValueError(f"unknown setting {name!r}")
            op.setdefault("params", {})[p.name] = int(round(value)) if p.kind == "int" else float(value)
    return validate(out)
