"""Strategy interface: subclass Strategy and implement on_bar(context) -> list of orders."""
from __future__ import annotations

from dataclasses import asdict, dataclass

from .context import Context
from .orders import Order


@dataclass(frozen=True)
class Param:
    name: str
    kind: str          # "int" or "float"
    default: float
    minimum: float
    maximum: float
    description: str

    def to_dict(self) -> dict:
        return asdict(self)


class Strategy:
    """Base class. on_bar is called once per bar, after that bar has closed.

    Orders returned from on_bar(ctx) at bar i are tried on bar i+1 only. A
    market order therefore fills at bar i+1's open, never at bar i's close.
    A strategy may keep its own state on self between calls.
    """

    name: str = "base"
    label: str = "Base strategy"
    description: str = ""
    parameters: tuple[Param, ...] = ()
    needs_orderflow: bool = False   # True: needs exact trade data (BTC, ETH), see orderflow/features.py
    needs_alt: frozenset = frozenset()   # positioning sources needed (BTC, ETH): metrics, funding, dvol
    needs_markets: frozenset = frozenset()   # further markets whose candles a rule looks at (D-150)
    needs_cot: frozenset = frozenset()   # markets whose CFTC report a rule looks at (D-151)
    needs_spot: bool = False   # a rule looks at the spot market (D-152)
    needs_money: frozenset = frozenset()   # liquidity, mood or attention that a rule looks at (D-153 to D-155)

    def __init__(self, **params):
        self.params = self.validate(params)

    @classmethod
    def validate(cls, params: dict) -> dict:
        known = {p.name: p for p in cls.parameters}
        unknown = set(params) - set(known)
        if unknown:
            raise ValueError(f"{cls.label}: unknown parameter(s) {sorted(unknown)}; expected {sorted(known)}")
        out = {}
        for p in cls.parameters:
            value = params.get(p.name, p.default)
            value = int(value) if p.kind == "int" else float(value)
            if p.kind == "int" and float(params.get(p.name, p.default)) != value:
                raise ValueError(f"{cls.label}: {p.name} must be a whole number")
            if not p.minimum <= value <= p.maximum:
                raise ValueError(f"{cls.label}: {p.name} must be between {p.minimum} and {p.maximum}, got {value}")
            out[p.name] = value
        cls.check(out)
        return out

    @classmethod
    def check(cls, params: dict) -> None:
        """Cross-parameter rules; raise ValueError with a clear message."""

    def on_bar(self, ctx: Context) -> list[Order]:
        raise NotImplementedError

    @classmethod
    def describe(cls) -> dict:
        return {"name": cls.name, "label": cls.label, "description": cls.description,
                "parameters": [p.to_dict() for p in cls.parameters], "needs_orderflow": cls.needs_orderflow,
                "needs_alt": bool(cls.needs_alt), "alt_sources": sorted(cls.needs_alt)}
