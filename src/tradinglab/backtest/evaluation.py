"""Train/test split, parameter sweeps and walk-forward evaluation.

All three keep in-sample (the data used to choose settings) and out-of-sample
(data the choice never saw) results side by side, because a strategy tuned on
the same data it is judged on looks better than it is.
"""
from __future__ import annotations

import itertools
from dataclasses import dataclass

import pandas as pd

from ..contracts import ContractSpec
from .config import ExecutionConfig
from .engine import BacktestResult, run_backtest
from dataclasses import replace

from .risk import RiskConfig, RiskManaged
from .strategies import make_strategy

OVERFIT_WARNING = (
    "Choosing settings by testing many combinations on the same data overfits: the best "
    "in-sample result is partly luck and usually looks worse on new data. Judge settings by "
    "their out-of-sample column, and treat even that with caution."
)
MAX_COMBINATIONS = 60
RANK_METRICS = ("net_pnl", "sharpe", "profit_factor")
RISK_PREFIX = "risk."  # grid keys like risk.target_value vary the risk settings


def build_strategy(strategy: str, params: dict, spec: ContractSpec, risk: RiskConfig | None = None):
    """A strategy with its parameters; `risk.*` keys override the risk settings."""
    plain = {k: v for k, v in params.items() if not k.startswith(RISK_PREFIX)}
    overrides = {k[len(RISK_PREFIX):]: v for k, v in params.items() if k.startswith(RISK_PREFIX)}
    for key in ("atr_period", "max_bars_in_trade"):
        if key in overrides:
            overrides[key] = int(overrides[key])
    if risk is None and strategy.startswith("builder:"):
        # A builder strategy's own stops, targets and sizing apply unless the request
        # sets different ones: same rule in Backtest, Optimize, Robustness, Portfolio (A-01).
        from ..builder.store import load
        risk = RiskConfig(**load(strategy.split(":", 1)[1])["risk"])
    settings = replace(risk or RiskConfig(), **overrides) if overrides else risk
    inner = make_strategy(strategy, plain)
    if settings is None or settings.is_default:
        return inner
    return RiskManaged(inner, settings, spec)


def split_index(n: int, train_fraction: float) -> int:
    if not 0.1 <= train_fraction <= 0.9:
        raise ValueError("train_fraction must be between 0.1 and 0.9")
    cut = int(n * train_fraction)
    if cut < 2 or n - cut < 2:
        raise ValueError("Not enough bars to split into train and test.")
    return cut


def run_train_test(bars: pd.DataFrame, strategy: str, params: dict, spec: ContractSpec,
                   config: ExecutionConfig, train_fraction: float,
                   risk: RiskConfig | None = None) -> tuple[BacktestResult, BacktestResult, int]:
    """In-sample run on the first part; out-of-sample on the rest, warmed up on the first part."""
    cut = split_index(len(bars), train_fraction)
    train = run_backtest(bars.iloc[:cut], build_strategy(strategy, params, spec, risk), spec, config)
    test = run_backtest(bars, build_strategy(strategy, params, spec, risk), spec, config, trade_start=cut)
    return train, test, cut


def expand_grid(grid: dict[str, list]) -> list[dict]:
    if not grid:
        raise ValueError("The parameter grid is empty.")
    names = sorted(grid)
    values = [list(dict.fromkeys(grid[name])) for name in names]
    combos = [dict(zip(names, combo)) for combo in itertools.product(*values)]
    if len(combos) > MAX_COMBINATIONS:
        raise ValueError(f"{len(combos)} combinations requested; the limit is {MAX_COMBINATIONS}.")
    return combos


def _score(result: BacktestResult, rank_by: str) -> float:
    if rank_by not in RANK_METRICS:
        raise ValueError(f"rank_by must be one of {RANK_METRICS}")
    value = getattr(result.metrics, rank_by)
    return float("-inf") if value is None else float(value)


@dataclass
class SweepRow:
    params: dict
    in_sample: BacktestResult
    out_of_sample: BacktestResult


def parameter_sweep(bars: pd.DataFrame, strategy: str, grid: dict[str, list], spec: ContractSpec,
                    config: ExecutionConfig, train_fraction: float, rank_by: str = "net_pnl",
                    risk: RiskConfig | None = None) -> tuple[list[SweepRow], int]:
    """Every combination run in-sample and out-of-sample; sorted by the in-sample score."""
    rows = []
    cut = split_index(len(bars), train_fraction)
    for params in expand_grid(grid):
        try:
            train, test, _ = run_train_test(bars, strategy, params, spec, config, train_fraction, risk)
        except ValueError:
            continue  # an invalid combination such as fast >= slow
        shown = {**train.params, **{k: v for k, v in params.items() if k.startswith(RISK_PREFIX)}}
        rows.append(SweepRow(shown, train, test))
    if not rows:
        raise ValueError("No valid parameter combination in the grid.")
    rows.sort(key=lambda row: (-_score(row.in_sample, rank_by), sorted(row.params.items())))
    return rows, cut


@dataclass
class Fold:
    number: int
    train_start: int
    train_end: int
    test_end: int
    chosen: dict
    in_sample: BacktestResult
    out_of_sample: BacktestResult


def walk_forward(bars: pd.DataFrame, strategy: str, grid: dict[str, list], spec: ContractSpec,
                 config: ExecutionConfig, folds: int, rank_by: str = "net_pnl",
                 risk: RiskConfig | None = None) -> list[Fold]:
    """Rolling windows: choose settings on 3 parts, test them on the next 1 part, step forward.

    With F folds the data is cut into F + 3 equal parts. Fold k trains on parts
    k..k+2 and tests on part k+3, so every test part is unseen when chosen.
    """
    if not 1 <= folds <= 12:
        raise ValueError("folds must be between 1 and 12")
    part = len(bars) // (folds + 3)
    if part < 20:
        raise ValueError("Not enough bars for that many folds.")
    combos = expand_grid(grid)
    results = []
    for k in range(folds):
        start, train_end = k * part, (k + 3) * part
        test_end = train_end + part
        window = bars.iloc[start:test_end]
        best, best_params = None, None
        for params in combos:
            try:
                candidate = run_backtest(bars.iloc[start:train_end], build_strategy(strategy, params, spec, risk), spec, config)
            except ValueError:
                continue
            if best is None or _score(candidate, rank_by) > _score(best, rank_by):
                best, best_params = candidate, params
        if best is None:
            raise ValueError("No valid parameter combination in the grid.")
        test = run_backtest(window, build_strategy(strategy, best_params, spec, risk), spec, config,
                            trade_start=train_end - start)
        chosen = {**best.params, **{k: v for k, v in best_params.items() if k.startswith(RISK_PREFIX)}}
        results.append(Fold(k + 1, start, train_end, test_end, chosen, best, test))
    return results
