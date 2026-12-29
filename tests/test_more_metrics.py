"""Buy-and-hold beside a backtest, and the further figures (brief items 15 and 16), worked out by hand."""
import math
import statistics

import pandas as pd
import pytest

from backtest_helpers import Scripted, config, ohlc_bars
from conftest import utc
from tradinglab.backtest.engine import run_backtest
from tradinglab.backtest.metrics import compute_metrics
from tradinglab.backtest.orders import BUY, SELL, Order, Trade
from tradinglab.backtest.report import result_to_dict
from tradinglab.contracts import load_contracts

ES = load_contracts()["ES"]

ROWS = [(100, 101, 99, 100), (100, 103, 98, 102), (102, 106, 101, 105), (105, 107, 90, 104), (104, 108, 103, 108), (108, 109, 107, 108)]


def run(plan, **more):
    return run_backtest(ohlc_bars(ROWS), Scripted(plan), ES, config(slippage_ticks=0, **more))


def test_each_trade_knows_what_it_risked_and_how_far_it_went():
    # Bought at bar 1's open (100) with a stop 20 points away, sold at bar 4's open (104).
    result = run({0: [Order(BUY, 1, stop_distance=20.0)], 3: [Order(SELL, 1)]})
    t = result.trades[0]
    assert (t.entry_price, t.exit_price) == (100, 104)
    assert t.risk == 20 * 50
    assert t.mae == (100 - 90) * 50      # the lowest low while held
    assert t.mfe == (107 - 100) * 50     # the highest high while held; the exit candle only gives its fill price
    m = result.metrics
    assert m.expectancy == pytest.approx(t.net_pnl)
    assert m.average_r == pytest.approx(t.net_pnl / 1000) and m.trades_with_risk == 1
    assert m.average_mae == t.mae and m.average_mfe == t.mfe


def test_without_a_stop_there_is_no_r():
    m = run({0: [Order(BUY, 1)], 3: [Order(SELL, 1)]}).metrics
    assert m.average_r is None and m.trades_with_risk == 0


def test_streaks_time_under_water_and_sortino_by_hand():
    def trade(net):
        return Trade("long", 1, "t0", 100.0, "t1", 101.0, 1, net, 0.0, net, "x", "")
    index = pd.date_range(utc(2026, 1, 12, 15), periods=5, freq="1D", tz="UTC").as_unit("ns")
    equity = pd.Series([100_000, 101_000, 100_000, 100_500, 102_000], index=index, dtype="float64")
    m = compute_metrics([trade(n) for n in (5, -1, -2, 3, -1, -1, -1, 4)], [], equity, equity * 0, 100_000, ES.session)
    assert m.longest_losing_streak == 3
    assert m.longest_underwater_days == 3.0     # from the peak on the 13th to the new one on the 16th
    returns = [0, 0.01, 100_000 / 101_000 - 1, 0.005, 102_000 / 100_500 - 1]
    downside = math.sqrt(sum(min(r, 0) ** 2 for r in returns) / len(returns))
    assert m.sortino == pytest.approx(statistics.mean(returns) / downside * math.sqrt(252))
    assert m.calmar is None                       # five days are too few to speak of a year


def test_buy_and_hold_uses_the_same_window_capital_and_costs():
    result = run_backtest(ohlc_bars(ROWS), Scripted({}), ES, config(slippage_ticks=1, close_at_end=True), trade_start=1)
    contracts = 100_000 / (100.25 * 50)          # bought at the first window candle's open, one tick worse
    first = 100_000 - contracts * 2.5 + contracts * (102 - 100.25) * 50
    assert result.benchmark.iloc[0] == pytest.approx(first)
    last = 100_000 - 2 * contracts * 2.5 + contracts * (107.75 - 100.25) * 50   # sold one tick worse at the end
    assert result.benchmark.iloc[-1] == pytest.approx(last)
    assert list(result.benchmark.index) == list(result.equity.index)
    out = result_to_dict(result)
    assert out["benchmark_metrics"]["net_pnl"] == pytest.approx(last - 100_000) and len(out["benchmark"]) == len(out["equity"])


def test_trades_are_split_by_hour_weekday_month_side_and_market_regime():
    result = run({0: [Order(BUY, 1)], 2: [Order(SELL, 1)], 3: [Order(SELL, 1)], 4: [Order(BUY, 1)]})
    splits = result_to_dict(result)["splits"]
    assert set(splits) == {"Hour (UTC)", "Weekday", "Month", "Side", "Market when entered"}
    assert [(g["group"], g["trades"]) for g in splits["Side"]] == [("long", 1), ("short", 1)]
    assert sum(g["net_pnl"] for g in splits["Side"]) == pytest.approx(sum(t.net_pnl for t in result.trades))
    assert splits["Weekday"][0]["group"] == "Wednesday"
    assert [g["group"] for g in splits["Market when entered"]] == ["not enough candles to tell"]
