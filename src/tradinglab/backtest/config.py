"""Execution assumptions, loaded from config/execution.toml.

Commission has two models, chosen per instrument in config/contracts.toml:
  per_contract  commission_per_contract_per_side dollars per contract (CME)
  percent       a rate times the fill's dollar value (crypto); the rate comes
                from the instrument unless commission_rate_per_side overrides it
The Sharpe annualization comes from the instrument's session (252 CME, 365 crypto).
"""
from __future__ import annotations

import tomllib
from dataclasses import asdict, dataclass, replace
from pathlib import Path

from ..settings import CONFIG_DIR

COMMISSION_IS_PLACEHOLDER = True  # until the owner supplies their broker's real figure


@dataclass(frozen=True)
class ExecutionConfig:
    commission_per_contract_per_side: float
    slippage_ticks: float
    initial_capital: float
    close_at_end: bool = True
    commission_rate_per_side: float | None = None  # overrides the instrument's percent rate

    def __post_init__(self) -> None:
        if self.commission_per_contract_per_side < 0:
            raise ValueError("commission cannot be negative")
        if self.commission_rate_per_side is not None and not 0 <= self.commission_rate_per_side <= 0.01:
            raise ValueError("commission rate must be between 0 and 1% of the trade's value")
        if not 0 <= self.slippage_ticks <= 50:
            raise ValueError("slippage must be between 0 and 50 ticks")
        if self.initial_capital <= 0:
            raise ValueError("initial capital must be positive")

    def to_dict(self) -> dict:
        return asdict(self)

    def with_overrides(self, **overrides) -> "ExecutionConfig":
        clean = {k: v for k, v in overrides.items() if v is not None}
        return replace(self, **clean)


def load_execution_config(path: Path = CONFIG_DIR / "execution.toml") -> ExecutionConfig:
    with path.open("rb") as handle:
        raw = tomllib.load(handle)
    execution = raw["execution"]
    return ExecutionConfig(
        commission_per_contract_per_side=float(execution["commission_per_contract_per_side"]),
        slippage_ticks=float(execution["slippage_ticks"]),
        initial_capital=float(execution["initial_capital"]),
        close_at_end=bool(execution.get("close_at_end", True)),
    )
