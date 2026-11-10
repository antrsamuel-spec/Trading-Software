"""Metric formulas checked against numbers worked out by hand."""
import math
import statistics

import pandas as pd
import pytest

from conftest import utc
from tradinglab.backtest.metrics import compute_metrics, drawdown, sharpe_ratio
from tradinglab.backtest.orders import Trade
from tradinglab.contracts import load_contracts

SESSION = load_contracts()["ES"].session


def trade(net):
    return Trade("long", 1, "t0", 100.0, "t1", 101.0, 1, net + 5.0, 5.0, net, "x", "")


def equity_series(values, start=utc(2026, 1, 14, 15)):
    index = pd.date_range(start, periods=len(values), freq="5min", tz="UTC").as_unit("ns")
    return pd.Series(values, index=index, dtype="float64")


def test_trade_statistics_by_hand():
    trades = [trade(100.0), trade(-50.0), trade(200.0), trade(-25.0)]
    eq = equity_series([100_000, 100_225])
    m = compute_metrics(trades, [], eq, pd.Series([0, 0], index=eq.index), 100_000, SESSION)
    assert m.trades == 4 and m.wins == 2 and m.losses == 2
    assert m.win_rate == 0.5                      # 2 of 4
    assert m.average_win == 150.0                 # (100 + 200) / 2
    assert m.average_loss == -37.5                # (-50 - 25) / 2
    assert m.profit_factor == 4.0                 # 300 / 75
    assert m.net_pnl == 225.0
    assert m.return_pct == pytest.approx(0.225)   # 225 / 100,000 * 100


def test_profit_factor_undefined_without_losses():
    eq = equity_series([100_000, 100_100])
    m = compute_metrics([trade(100.0)], [], eq, pd.Series([0, 0], index=eq.index), 100_000, SESSION)
    assert m.profit_factor is None
    assert m.average_loss is None


def test_break_even_trade_counts_as_not_winning():
    eq = equity_series([100_000, 100_000])
    m = compute_metrics([trade(0.0), trade(10.0)], [], eq, pd.Series([0, 0], index=eq.index), 100_000, SESSION)
    assert m.win_rate == 0.5 and m.losses == 1


def test_max_drawdown_by_hand():
    eq = equity_series([100_000, 101_000, 100_500, 102_000, 99_000, 100_000])
    m = compute_metrics([], [], eq, pd.Series([0] * 6, index=eq.index), 100_000, SESSION)
    assert m.max_drawdown == 3_000.0                         # peak 102,000 to trough 99,000
    assert m.max_drawdown_pct == pytest.approx(3_000 / 102_000 * 100)
    assert drawdown(eq)["drawdown"].tolist() == [0, 0, -500, 0, -3000, -2000]


def test_time_in_market_by_hand():
    eq = equity_series([100_000] * 4)
    m = compute_metrics([], [], eq, pd.Series([0, 1, -1, 0], index=eq.index), 100_000, SESSION)
    assert m.time_in_market_pct == 50.0


def test_sharpe_by_hand_on_three_trading_days():
    # One bar per CME trading day (Wed, Thu, Fri at 15:00 UTC); end-of-day equity:
    eq = pd.Series([101_000.0, 100_000.0, 102_000.0],
                   index=pd.DatetimeIndex([utc(2026, 1, 14, 15), utc(2026, 1, 15, 15), utc(2026, 1, 16, 15)]).as_unit("ns"))
    returns = [101_000 / 100_000 - 1, 100_000 / 101_000 - 1, 102_000 / 100_000 - 1]
    expected = statistics.mean(returns) / statistics.stdev(returns) * math.sqrt(252)
    assert sharpe_ratio(eq, 100_000, SESSION, 252) == pytest.approx(expected)


def test_sharpe_groups_bars_into_cme_trading_days():
    # Wednesday 23:00 UTC is Thursday's trading day in winter (opens 17:00 CT).
    eq = pd.Series([100_500.0, 101_000.0, 100_000.0],
                   index=pd.DatetimeIndex([utc(2026, 1, 14, 20), utc(2026, 1, 14, 23, 30),
                                           utc(2026, 1, 15, 15)]).as_unit("ns"))
    returns = [100_500 / 100_000 - 1, 100_000 / 100_500 - 1]
    expected = statistics.mean(returns) / statistics.stdev(returns) * math.sqrt(252)
    assert sharpe_ratio(eq, 100_000, SESSION, 252) == pytest.approx(expected)


def test_sharpe_undefined_for_one_day_or_flat_equity():
    one_day = equity_series([100_000, 100_100])
    flat = pd.Series([100_000.0] * 3, index=pd.DatetimeIndex(
        [utc(2026, 1, 14, 15), utc(2026, 1, 15, 15), utc(2026, 1, 16, 15)]).as_unit("ns"))
    assert sharpe_ratio(one_day, 100_000, SESSION, 252) is None
    assert sharpe_ratio(flat, 100_000, SESSION, 252) is None
