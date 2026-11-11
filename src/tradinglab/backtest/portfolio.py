"""Portfolio backtesting (Phase 8): several strategy legs combined with shared capital.

How legs are combined (D-071):
  * Each leg is an ordinary backtest run with the portfolio's full capital and its
    own sizing. Its profit path is pnl_i(t) = equity_i(t) - capital.
  * Weights scale each leg's profit: portfolio equity = capital + sum_i w_i * pnl_i.
    A weight of 0.5 on a one-contract strategy is treated as half a contract: a
    fractional-allocation APPROXIMATION, stated in every result.
  * Legs trade on different calendars (CME vs 24/7 crypto), so everything is
    combined per UTC calendar day: each leg's last equity of the day, carried
    forward on days it has no bars. Days on which no leg has a bar (weekends for
    an all-CME portfolio) are dropped before computing returns.
  * Sharpe uses 252 periods per year if every leg is a CME instrument, else 365.
  * Drawdowns are measured on EVERY bar of every leg combined (each leg's equity
    carried forward between its own bars), not on daily closes, which would hide
    losses that recover within a day (A-03). The drawdown chart shows each day's
    worst point.

Weighting:
  equal        1/n each
  custom       the given weights, scaled to sum to 1
  inverse_vol  1 / standard deviation of each leg's daily P&L, scaled to sum to 1.
               Estimated from the SAME period it is applied to (in-sample), which
               flatters the result; the output says so.
"""
from __future__ import annotations

import math

import numpy as np
import pandas as pd

WEIGHTINGS = ("equal", "custom", "inverse_vol")
MAX_LEGS = 10
APPROXIMATION_NOTE = ("Weights scale each leg's profit (a weight of 0.5 on a 1-contract strategy counts as half a "
                      "contract). Real accounts trade whole contracts, so treat small weights as an approximation.")
INVERSE_VOL_NOTE = ("Inverse-volatility weights were estimated from the same period they are applied to (in-sample); "
                    "this flatters the result. Judge them on a later period.")


def daily_pnl(equity: pd.Series, capital: float) -> pd.Series:
    """Profit at the end of each UTC calendar day on which the leg has bars."""
    days = equity.index.tz_convert("UTC").floor("D")
    return pd.Series((equity - capital).to_numpy(), index=days).groupby(level=0).last()


def align(legs: list[pd.Series]) -> tuple[pd.DataFrame, pd.Series]:
    """Leg P&L per UTC day over the union of days (carried forward; 0 before a leg starts),
    and a mask of days on which at least one leg had bars."""
    days = pd.DatetimeIndex(sorted(set().union(*[set(s.index) for s in legs])))
    frame = pd.DataFrame({i: s.reindex(days) for i, s in enumerate(legs)})
    active = frame.notna().any(axis=1)
    return frame.ffill().fillna(0.0), active


def weights_for(mode: str, legs_pnl: pd.DataFrame, custom: list[float] | None) -> np.ndarray:
    n = legs_pnl.shape[1]
    if mode == "equal":
        return np.full(n, 1.0 / n)
    if mode == "custom":
        if custom is None or len(custom) != n:
            raise ValueError(f"custom weighting needs {n} weights, one per leg")
        w = np.asarray(custom, dtype="float64")
        if (w < 0).any() or w.sum() <= 0:
            raise ValueError("weights must be zero or positive, and not all zero")
        return w / w.sum()
    if mode == "inverse_vol":
        vol = legs_pnl.diff().iloc[1:].std(ddof=1).to_numpy()
        if len(legs_pnl) < 3 or not np.all(np.isfinite(vol)) or (vol <= 0).any():
            raise ValueError("inverse-volatility weighting needs every leg to have varying daily P&L (at least 3 days)")
        inv = 1.0 / vol
        return inv / inv.sum()
    raise ValueError(f"weighting must be one of {', '.join(WEIGHTINGS)}")


def max_drawdown(path: np.ndarray, capital: float) -> tuple[float, float]:
    """Deepest fall from a peak as (dollars, percent), both <= 0. Results report the positive size."""
    equity = capital + np.concatenate([[0.0], path])
    peak = np.maximum.accumulate(equity)
    dd = equity - peak
    k = int(np.argmin(dd))
    return float(dd[k]), float(dd[k] / peak[k] * 100) if peak[k] else 0.0


def correlation(changes: pd.DataFrame) -> list[list[float | None]]:
    n = changes.shape[1]
    out: list[list[float | None]] = [[None] * n for _ in range(n)]
    sd = changes.std(ddof=1)
    for i in range(n):
        for j in range(n):
            if sd.iloc[i] > 0 and sd.iloc[j] > 0:
                out[i][j] = float(np.corrcoef(changes.iloc[:, i], changes.iloc[:, j])[0, 1])
    return out


def intraday_paths(leg_bars: list[pd.Series], weights: np.ndarray) -> pd.DataFrame:
    """Weighted P&L of each leg on the union of all bar times (carried forward; 0 before a leg starts)."""
    times = pd.DatetimeIndex(sorted(set().union(*[set(s.index) for s in leg_bars])))
    frame = pd.DataFrame({i: s.reindex(times) for i, s in enumerate(leg_bars)}).ffill().fillna(0.0)
    return frame * weights


def combine(leg_pnls: list[pd.Series], capital: float, mode: str = "equal", custom: list[float] | None = None,
            all_cme: bool = False, leg_bars: list[pd.Series] | None = None) -> dict:
    """leg_pnls: daily P&L per leg (daily_pnl). leg_bars: the same legs' P&L at every bar, for drawdowns."""
    if not 1 <= len(leg_pnls) <= MAX_LEGS:
        raise ValueError(f"a portfolio has 1 to {MAX_LEGS} legs")
    frame, active = align(leg_pnls)
    w = weights_for(mode, frame, custom)
    weighted = frame * w
    total = weighted.sum(axis=1)
    equity = capital + total
    act_equity = equity[active]
    levels = np.concatenate([[capital], act_equity.to_numpy()])
    returns = levels[1:] / levels[:-1] - 1.0
    periods = 252 if all_cme else 365
    sd = returns.std(ddof=1) if len(returns) > 1 else 0.0
    sharpe = float(returns.mean() / sd * math.sqrt(periods)) if sd > 0 else None
    fine = intraday_paths(leg_bars, w) if leg_bars is not None else weighted
    fine_total = fine.sum(axis=1)
    # Reported as positive amounts, like the single-backtest metrics (A-04).
    low, low_pct = max_drawdown(fine_total.to_numpy(), capital)
    dd, dd_pct = -low, -low_pct
    leg_dds = [-max_drawdown(fine[i].to_numpy(), capital)[0] for i in fine.columns]
    fine_equity = capital + fine_total
    fine_dd = fine_equity - np.maximum(fine_equity.cummax(), capital)
    worst_per_day = fine_dd.groupby(fine_dd.index.tz_convert("UTC").floor("D")).min()
    sum_dd = float(sum(leg_dds))
    changes = frame[active].diff().iloc[1:] if active.sum() > 1 else frame.iloc[0:0]
    return {
        "weights": [float(x) for x in w],
        "days": int(active.sum()),
        "periods_per_year": periods,
        "metrics": {"net_pnl": float(total.iloc[-1]), "return_pct": float(total.iloc[-1] / capital * 100),
                    "max_drawdown": dd, "max_drawdown_pct": dd_pct, "sharpe": sharpe},
        "contributions": [float(x) for x in weighted.iloc[-1]],
        "leg_max_drawdowns": leg_dds,
        "diversification": {"sum_of_leg_drawdowns": sum_dd, "portfolio_drawdown": dd,
                            "drawdown_reduction_pct": float((1 - dd / sum_dd) * 100) if sum_dd > 0 else None},
        "correlation": correlation(changes) if len(changes) > 2 else None,
        "equity": [{"time": int(t.value // 1_000_000_000), "value": float(v)} for t, v in equity.items()],
        "drawdown": [{"time": int(t.value // 1_000_000_000), "value": float(v)} for t, v in worst_per_day.items()],
        "drawdown_resolution": "every bar" if leg_bars is not None else "daily closes",
        "legs_equity": [[{"time": int(t.value // 1_000_000_000), "value": float(capital + v)} for t, v in weighted[i].items()]
                        for i in weighted.columns],
        "daily_returns": returns,
    }
