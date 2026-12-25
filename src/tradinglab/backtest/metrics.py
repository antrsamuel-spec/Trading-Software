"""Performance metrics. Formulas are spelled out so they can be checked by hand.

  net P&L          final equity - initial capital (after commissions, slippage and funding payments)
  win rate         trades with net P&L > 0, divided by all trades
  average win      mean net P&L of winning trades (net P&L > 0)
  average loss     mean net P&L of the other trades (net P&L <= 0; break-even
                   counts here, so it is zero or negative)
  profit factor    sum of winning net P&L / |sum of losing net P&L|; None if no losers
  max drawdown     largest fall of equity from a previous peak, in dollars and as
                   a percentage of that peak
  Sharpe ratio     mean(daily return) / sample stdev(daily return) * sqrt(N).
                   Daily = the instrument's trading day (CME trade date; UTC
                   day for 24/7 crypto), using the last equity of each day,
                   with the initial capital as the starting point. N = 252 for
                   CME, 365 for crypto. Risk-free rate 0. None with fewer than
                   2 days or zero variation.
  time in market   share of bars that closed with a position open
  funding          payments of a perpetual contract while a position was held, dividends included:
                   received (+) or paid (-); 0 for markets without such payments
"""
from __future__ import annotations

import math
from dataclasses import asdict, dataclass

import numpy as np
import pandas as pd

from ..contracts import SessionSpec
from ..sessions import classify_bars
from .orders import Fill, Trade

SHARPE_ASSUMPTION = ("Sharpe = mean / sample standard deviation of daily returns x sqrt(N); "
                     "N = 252 with daily = CME trading day for futures, N = 365 with daily = UTC day "
                     "for 24/7 crypto; risk-free rate 0.")


@dataclass(frozen=True)
class Metrics:
    net_pnl: float
    return_pct: float
    trades: int
    wins: int
    losses: int
    win_rate: float | None
    average_win: float | None
    average_loss: float | None
    profit_factor: float | None
    max_drawdown: float
    max_drawdown_pct: float
    sharpe: float | None
    time_in_market_pct: float
    total_commission: float
    total_slippage: float
    bars: int
    trading_days: int
    total_funding: float = 0.0

    def to_dict(self) -> dict:
        return asdict(self)


def drawdown(equity: pd.Series) -> pd.DataFrame:
    peak = equity.cummax()
    return pd.DataFrame({"drawdown": equity - peak, "drawdown_pct": (equity - peak) / peak * 100.0})


def daily_equity(equity: pd.Series, session: SessionSpec) -> pd.Series:
    days = classify_bars(equity.index, session)["trading_day"]
    frame = pd.DataFrame({"equity": equity.to_numpy(), "day": days.to_numpy()}).dropna(subset=["day"])
    return frame.groupby("day", sort=True)["equity"].last()


def sharpe_ratio(equity: pd.Series, initial: float, session: SessionSpec, annualization_days: int) -> float | None:
    per_day = daily_equity(equity, session)
    if len(per_day) < 2:
        return None
    levels = np.concatenate([[initial], per_day.to_numpy()])
    returns = levels[1:] / levels[:-1] - 1.0
    deviation = returns.std(ddof=1)
    if not np.isfinite(deviation) or deviation == 0:
        return None
    return float(returns.mean() / deviation * math.sqrt(annualization_days))


def compute_metrics(trades: list[Trade], fills: list[Fill], equity: pd.Series, position: pd.Series,
                    initial: float, session: SessionSpec, annualization_days: int = 252, funding: float = 0.0) -> Metrics:
    net = [t.net_pnl for t in trades]
    winners = [x for x in net if x > 0]
    losers = [x for x in net if x <= 0]
    gross_losses = sum(x for x in net if x < 0)
    final = float(equity.iloc[-1])
    dd = drawdown(equity)
    return Metrics(
        net_pnl=final - initial,
        return_pct=(final - initial) / initial * 100.0,
        trades=len(trades),
        wins=len(winners),
        losses=len(losers),
        win_rate=len(winners) / len(trades) if trades else None,
        average_win=sum(winners) / len(winners) if winners else None,
        average_loss=sum(losers) / len(losers) if losers else None,
        profit_factor=sum(winners) / abs(gross_losses) if gross_losses < 0 else None,
        max_drawdown=float(-dd["drawdown"].min()),
        max_drawdown_pct=float(-dd["drawdown_pct"].min()),
        sharpe=sharpe_ratio(equity, initial, session, annualization_days),
        time_in_market_pct=float((position != 0).mean() * 100.0),
        total_commission=sum(f.commission for f in fills),
        total_slippage=sum(f.slippage_cost for f in fills),
        bars=len(equity),
        trading_days=len(daily_equity(equity, session)),
        total_funding=funding,
    )
