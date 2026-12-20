"""Robustness lab (Phase 6): is a backtest result skill, luck, or fragile? Formulas spelled out.

1. Trade-order Monte Carlo (reshuffle). The same trades in a random order: final
   P&L is unchanged, but the path differs, so this shows how deep a drawdown the
   SAME trades could have produced. Reports percentiles of max drawdown.
2. Trade bootstrap. Draw N trades WITH replacement from the N trades, many times:
   a spread of plausible net P&L if the future resembles the sample. Reports
   percentiles and the share of runs that lose money.
3. Daily-return bootstrap. Resample trading days with replacement: a 90%
   confidence interval for the annualised Sharpe ratio.
4. Probabilistic Sharpe ratio (PSR; Bailey & Lopez de Prado 2012). Probability
   that the true Sharpe is above 0, given the sample length, skew and kurtosis:
       PSR = Phi( (SR - SR0) * sqrt(T - 1) / sqrt(1 - g3*SR + (g4 - 1)/4 * SR^2) )
   SR is per day (not annualised), T = days, g3 = skewness, g4 = kurtosis (normal = 3).
5. Deflated Sharpe ratio (DSR; Bailey & Lopez de Prado 2014). PSR with SR0 raised
   to the best Sharpe expected from luck alone after trying N settings:
       SR0 = sqrt(V) * ( (1 - y) * Phi^-1(1 - 1/N) + y * Phi^-1(1 - 1/(N e)) ),  y = 0.5772...
   V = variance of the Sharpe estimates across the trials. When the trials are
   not available, V is the sampling variance of one Sharpe estimate,
   (1 - g3*SR + (g4 - 1)/4 * SR^2) / (T - 1); this is stated in the output.
6. Cost stress. The same backtest with commission and slippage multiplied.

Every random draw uses a fixed seed, so the same request gives the same numbers.
"""
from __future__ import annotations

import math
from dataclasses import asdict, dataclass
from statistics import NormalDist

import numpy as np
import pandas as pd

from ..contracts import ContractSpec
from .config import ExecutionConfig
from .engine import BacktestResult, run_backtest
from .metrics import daily_equity, drawdown

EULER_GAMMA = 0.5772156649015329
NORMAL = NormalDist()
PERCENTILES = (5, 25, 50, 75, 95)
STRESS_SCENARIOS = (  # (label, commission multiplier, slippage multiplier)
    ("As tested", 1.0, 1.0),
    ("Fees x2", 2.0, 1.0),
    ("Slippage x2", 1.0, 2.0),
    ("Fees x2 and slippage x2", 2.0, 2.0),
    ("Fees x3 and slippage x3", 3.0, 3.0),
)
MAX_RUNS = 20_000


def _pct(values: np.ndarray) -> dict[str, float]:
    return {f"p{p}": float(np.percentile(values, p)) for p in PERCENTILES}


def max_drawdown_of_path(pnls: np.ndarray, initial: float) -> float:
    """Largest fall from a peak (dollars, <= 0) of the equity path initial + cumulative P&L."""
    equity = initial + np.concatenate([[0.0], np.cumsum(pnls)])
    return float((equity - np.maximum.accumulate(equity)).min())


def reshuffle(pnls: np.ndarray, initial: float, runs: int, seed: int) -> dict:
    rng = np.random.default_rng(seed)
    dds = np.array([max_drawdown_of_path(rng.permutation(pnls), initial) for _ in range(runs)])
    actual = max_drawdown_of_path(pnls, initial)
    return {"runs": runs, "max_drawdown": _pct(dds), "actual_max_drawdown": actual,
            "worse_than_actual_pct": float((dds < actual).mean() * 100)}


def trade_bootstrap(pnls: np.ndarray, runs: int, seed: int) -> dict:
    rng = np.random.default_rng(seed + 1)
    totals = rng.choice(pnls, size=(runs, len(pnls)), replace=True).sum(axis=1)
    return {"runs": runs, "net_pnl": _pct(totals), "loss_probability_pct": float((totals < 0).mean() * 100),
            "histogram": _histogram(totals)}


def _histogram(values: np.ndarray, bins: int = 30) -> list[dict]:
    counts, edges = np.histogram(values, bins=bins)
    return [{"from": float(a), "to": float(b), "count": int(c)} for a, b, c in zip(edges[:-1], edges[1:], counts)]


def daily_returns(result: BacktestResult, spec: ContractSpec) -> np.ndarray:
    per_day = daily_equity(result.equity, spec.session)
    levels = np.concatenate([[result.config.initial_capital], per_day.to_numpy()])
    return levels[1:] / levels[:-1] - 1.0


def sharpe_bootstrap(returns: np.ndarray, annualization: int, runs: int, seed: int) -> dict | None:
    if len(returns) < 5:
        return None
    rng = np.random.default_rng(seed + 2)
    samples = rng.choice(returns, size=(runs, len(returns)), replace=True)
    sd = samples.std(axis=1, ddof=1)
    ok = sd > 0
    sharpe = samples.mean(axis=1)[ok] / sd[ok] * math.sqrt(annualization)
    if len(sharpe) == 0:
        return None
    return {"runs": runs, "low_90": float(np.percentile(sharpe, 5)), "median": float(np.percentile(sharpe, 50)),
            "high_90": float(np.percentile(sharpe, 95)), "below_zero_pct": float((sharpe < 0).mean() * 100)}


def moments(returns: np.ndarray) -> tuple[float, float, float]:
    """(per-period Sharpe, skewness, kurtosis with normal = 3); population moments as in the paper."""
    mean, sd = returns.mean(), returns.std(ddof=1)
    centered = returns - mean
    m2 = (centered ** 2).mean()
    skew = float((centered ** 3).mean() / m2 ** 1.5) if m2 > 0 else 0.0
    kurt = float((centered ** 4).mean() / m2 ** 2) if m2 > 0 else 3.0
    return float(mean / sd), skew, kurt


def sharpe_variance(sr: float, skew: float, kurt: float, periods: int) -> float:
    return max(1 - skew * sr + (kurt - 1) / 4 * sr * sr, 1e-12) / (periods - 1)


def probabilistic_sharpe(sr: float, periods: int, skew: float, kurt: float, benchmark: float = 0.0) -> float:
    denom = math.sqrt(max(1 - skew * sr + (kurt - 1) / 4 * sr * sr, 1e-12))
    return NORMAL.cdf((sr - benchmark) * math.sqrt(periods - 1) / denom)


def expected_max_sharpe(trials: int, variance: float) -> float:
    """SR0: the best per-period Sharpe expected from luck alone after `trials` tries."""
    if trials <= 1:
        return 0.0
    return math.sqrt(variance) * ((1 - EULER_GAMMA) * NORMAL.inv_cdf(1 - 1 / trials)
                                  + EULER_GAMMA * NORMAL.inv_cdf(1 - 1 / (trials * math.e)))


def sharpe_tests(returns: np.ndarray, annualization: int, trials: int, trial_sharpes: list[float] | None = None) -> dict | None:
    """PSR and DSR. `trial_sharpes` are annualised Sharpes of every setting tried, if known."""
    if len(returns) < 5 or returns.std(ddof=1) == 0:
        return None
    sr, skew, kurt = moments(returns)
    t = len(returns)
    if trial_sharpes and len(trial_sharpes) >= 2:
        per_period = np.array(trial_sharpes) / math.sqrt(annualization)
        variance, source = float(per_period.var(ddof=1)), "spread of the Sharpe ratios of the settings tried"
        trials = max(trials, len(trial_sharpes))  # the research log may know of more tries (D-134)
    else:
        variance, source = sharpe_variance(sr, skew, kurt, t), "sampling variance of one Sharpe estimate (trials not supplied)"
    sr0 = expected_max_sharpe(trials, variance)
    return {"sharpe_annual": sr * math.sqrt(annualization), "days": t, "skew": skew, "kurtosis": kurt,
            "psr": probabilistic_sharpe(sr, t, skew, kurt), "trials": trials,
            "luck_benchmark_annual": sr0 * math.sqrt(annualization),
            "dsr": probabilistic_sharpe(sr, t, skew, kurt, sr0), "variance_source": source}


@dataclass(frozen=True)
class StressRow:
    label: str
    commission_multiplier: float
    slippage_multiplier: float
    net_pnl: float
    sharpe: float | None
    max_drawdown: float
    trades: int
    total_costs: float

    def to_dict(self) -> dict:
        return asdict(self)


def stressed_config(config: ExecutionConfig, spec: ContractSpec, fee_x: float, slip_x: float) -> ExecutionConfig:
    rate = config.commission_rate_per_side if config.commission_rate_per_side is not None else spec.commission_rate_per_side
    slippage = config.slippage_ticks * slip_x if config.slippage_ticks > 0 else (slip_x - 1.0)  # 0 ticks -> +1, +2
    return config.with_overrides(
        commission_per_contract_per_side=config.commission_per_contract_per_side * fee_x,
        commission_rate_per_side=min(rate * fee_x, 0.01) if spec.commission_model == "percent" else None,
        slippage_ticks=min(slippage, 50.0))


def cost_stress(bars: pd.DataFrame, make_strategy, spec: ContractSpec, config: ExecutionConfig) -> list[StressRow]:
    rows = []
    for label, fee_x, slip_x in STRESS_SCENARIOS:
        result = run_backtest(bars, make_strategy(), spec, stressed_config(config, spec, fee_x, slip_x))
        m = result.metrics
        rows.append(StressRow(label, fee_x, slip_x, m.net_pnl, m.sharpe, m.max_drawdown, m.trades,
                              m.total_commission + m.total_slippage))
    return rows


def robustness_report(result: BacktestResult, bars: pd.DataFrame, make_strategy, spec: ContractSpec,
                      config: ExecutionConfig, runs: int = 2000, seed: int = 7, trials: int = 1,
                      trial_sharpes: list[float] | None = None) -> dict:
    if not 100 <= runs <= MAX_RUNS:
        raise ValueError(f"Monte Carlo runs must be between 100 and {MAX_RUNS}")
    if trials < 1:
        raise ValueError("number of settings tried must be at least 1")
    pnls = np.array([t.net_pnl for t in result.trades], dtype="float64")
    initial = config.initial_capital
    returns = daily_returns(result, spec)
    annual = spec.session.annualization_days
    warnings = []
    if len(pnls) < 30:
        warnings.append(f"Only {len(pnls)} trades: every statistic below is very uncertain; 30+ trades is a bare minimum.")
    if len(returns) < 60:
        warnings.append(f"Only {len(returns)} trading days: Sharpe-based tests need months of data to mean much.")
    dd = drawdown(result.equity)["drawdown"]
    return {
        "trades": len(pnls),
        "days": len(returns),
        "seed": seed,
        "reshuffle": reshuffle(pnls, initial, runs, seed) if len(pnls) >= 2 else None,
        "bootstrap": trade_bootstrap(pnls, runs, seed) if len(pnls) >= 2 else None,
        "sharpe_interval": sharpe_bootstrap(returns, annual, runs, seed),
        "sharpe_tests": sharpe_tests(returns, annual, trials, trial_sharpes),
        "stress": [row.to_dict() for row in cost_stress(bars, make_strategy, spec, config)],
        # Positive size, like the backtest metrics (A-04); the reshuffle section keeps drawdowns as values <= 0.
        "actual": {"net_pnl": result.metrics.net_pnl, "max_drawdown": -float(dd.min()) if len(dd) else 0.0,
                   "sharpe": result.metrics.sharpe},
        "warnings": warnings,
    }
