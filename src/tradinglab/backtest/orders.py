"""Orders a strategy can submit, and the records the engine produces."""
from __future__ import annotations

from dataclasses import asdict, dataclass

BUY, SELL = "buy", "sell"
MARKET, LIMIT, STOP = "market", "limit", "stop"


@dataclass(frozen=True)
class Order:
    """An instruction for the NEXT bar. Orders not filled on that bar are cancelled.

    side           "buy" or "sell"
    quantity       contracts, a positive whole number
    kind           "market" (next open), "limit" or "stop"
    price          required for limit and stop orders
    stop_distance  points; when this order opens or adds to a position, a
                   protective stop is placed this far from the fill price
    reduce_only    True: may only shrink the current position, never open or flip it
    tag            free text shown in the trade list
    """
    side: str
    quantity: int
    kind: str = MARKET
    price: float | None = None
    stop_distance: float | None = None
    reduce_only: bool = False
    tag: str = ""

    def __post_init__(self) -> None:
        if self.side not in (BUY, SELL):
            raise ValueError(f"side must be 'buy' or 'sell', got {self.side!r}")
        if not isinstance(self.quantity, int) or self.quantity <= 0:
            raise ValueError(f"quantity must be a positive whole number, got {self.quantity!r}")
        if self.kind not in (MARKET, LIMIT, STOP):
            raise ValueError(f"kind must be market, limit or stop, got {self.kind!r}")
        if self.kind != MARKET and self.price is None:
            raise ValueError(f"a {self.kind} order needs a price")
        if self.stop_distance is not None and self.stop_distance <= 0:
            raise ValueError("stop_distance must be positive")

    @property
    def signed_quantity(self) -> int:
        return self.quantity if self.side == BUY else -self.quantity


def market(side: str, quantity: int, **kwargs) -> Order:
    return Order(side, quantity, MARKET, **kwargs)


def limit(side: str, quantity: int, price: float, **kwargs) -> Order:
    return Order(side, quantity, LIMIT, price=price, **kwargs)


def stop(side: str, quantity: int, price: float, **kwargs) -> Order:
    return Order(side, quantity, STOP, price=price, **kwargs)


@dataclass(frozen=True)
class Fill:
    time: str
    bar_index: int
    side: str
    quantity: int
    price: float
    kind: str           # market, limit, stop, protective_stop, end_of_data
    commission: float
    slippage_cost: float
    tag: str

    def to_dict(self) -> dict:
        return asdict(self)


@dataclass(frozen=True)
class Trade:
    """One closed round trip (or the closed part of a position)."""
    direction: str      # long or short
    quantity: int
    entry_time: str
    entry_price: float
    exit_time: str
    exit_price: float
    bars_held: int
    gross_pnl: float
    commission: float
    net_pnl: float
    exit_reason: str
    entry_tag: str
    funding: float = 0.0    # payments of the perpetual contract while it was held: received (+) or paid (-)
    risk: float = 0.0       # money at risk to the first protective stop when entered; 0: entered without one
    mae: float = 0.0        # the worst it stood while open, as money (brief item 16)
    mfe: float = 0.0        # the best it stood while open

    def to_dict(self) -> dict:
        return asdict(self)


TRADE_CSV_COLUMNS = list(Trade.__dataclass_fields__)
