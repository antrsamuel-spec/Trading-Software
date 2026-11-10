"""The interface every bar data provider implements."""
from __future__ import annotations

from abc import ABC, abstractmethod
from datetime import datetime, timedelta

import pandas as pd

from ..errors import DataError


class BarAdapter(ABC):
    name: str

    # True: the provider already serves a continuous series for a root symbol.
    # False: bars come per contract and the platform builds the continuous series.
    provides_continuous: bool = False

    # The provider's newest row may still change even after its bar time has
    # passed, if it ends within this long of the fetch. See DECISIONS.md D-006.
    provisional_grace: timedelta = timedelta(0)

    def ensure_ready(self) -> None:
        """Raise a DataError explaining the fix if this adapter cannot be used."""

    def availability_problem(self) -> str | None:
        try:
            self.ensure_ready()
        except DataError as exc:
            return str(exc)
        return None

    # Which ContractSpec attribute holds this provider's continuous symbol.
    symbol_attribute: str = "yfinance_symbol"

    def provider_symbol(self, spec) -> str:
        symbol = getattr(spec, self.symbol_attribute, None)
        if not symbol:
            raise ValueError(f"{spec.symbol} has no {self.symbol_attribute} in config/contracts.toml")
        return symbol

    def earliest_available(self, interval: str, now: datetime) -> datetime | None:
        """Oldest instant the provider can serve for ``interval``; None if unlimited."""
        return None

    @abstractmethod
    def fetch_bars(self, symbol: str, interval: str, start: datetime, end: datetime) -> pd.DataFrame:
        """Return canonical bars (see data/schema.py) with bar open in [start, end)."""
