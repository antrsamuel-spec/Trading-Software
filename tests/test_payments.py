"""Funding payments and dividends inside a backtest (D-146)."""
from __future__ import annotations

import numpy as np
import pandas as pd
import pytest

from tradinglab.backtest.config import ExecutionConfig
from tradinglab.backtest.engine import run_backtest
from tradinglab.backtest.lookahead import lookahead_violations
from tradinglab.backtest.orders import BUY, SELL, limit, market
from tradinglab.backtest.payments import AT_OPEN, INSIDE, attach_payments
from tradinglab.backtest.ranking_data import RankingData
from tradinglab.backtest.strategy import Strategy
from tradinglab.contracts import load_contracts
from tradinglab.data.history import HistoryStore

HOUR = pd.Timedelta(hours=1)
SPEC = load_contracts()["BTC"]
FREE = ExecutionConfig(commission_per_contract_per_side=0.0, commission_rate_per_side=0.0, slippage_ticks=0, initial_capital=100_000.0)


def flat(n=24, price=100.0, freq="1h", start="2026-12-01"):
    index = pd.date_range(start, periods=n, freq=freq, tz="UTC").as_unit("ns")
    index.name = "ts"
    return pd.DataFrame({"open": price, "high": price, "low": price, "close": price, "volume": 1.0}, index=index)


def rates(pairs) -> pd.Series:
    return pd.Series([r for _, r in pairs], index=pd.DatetimeIndex([pd.Timestamp(t, tz="UTC") for t, _ in pairs]), dtype="float64")


class Plan(Strategy):
    """Orders at given candles."""
    name, label = "plan", "Plan"

    def __init__(self, orders):
        self.params, self.orders = {}, orders

    def on_bar(self, ctx):
        return self.orders.get(len(ctx.bars) - 1, [])


def run(bars, orders, config=FREE):
    return run_backtest(bars, Plan(orders), SPEC, config)


def test_payments_are_placed_on_the_right_candle():
    bars = flat(4, freq="4h")
    out = attach_payments(bars, pd.Timedelta(hours=4), rates([("2026-12-01 00:00", 1e-4), ("2026-12-01 08:00:01", 2e-4), ("2026-12-01 09:00", 3e-4), ("2026-12-01 10:00", 1e-4),
                                                                 ("2026-11-30 23:00", 9.0), ("2026-12-02 00:00", 9.0)]))
    assert out[AT_OPEN].tolist() == [1e-4, 0, 2e-4, 0] and np.allclose(out[INSIDE], [0, 0, 4e-4, 0])
    assert AT_OPEN not in bars.columns


def test_longs_pay_and_shorts_receive():
    bars = attach_payments(flat(), HOUR, rates([("2026-12-01 08:00", 1e-3)]))
    long, short = run(bars, {0: [market(BUY, 10)]}), run(bars, {0: [market(SELL, 10)]})
    money = 10 * 100.0 * SPEC.point_value * 1e-3
    assert long.metrics.total_funding == pytest.approx(-money) and short.metrics.total_funding == pytest.approx(money)
    assert long.metrics.net_pnl == pytest.approx(-money) and short.metrics.net_pnl == pytest.approx(money)
    assert long.trades[0].funding == pytest.approx(-money) and long.trades[0].net_pnl == pytest.approx(-money) and long.trades[0].gross_pnl == 0
    assert long.equity.iloc[7] == 100_000.0 and long.equity.iloc[8] == pytest.approx(100_000.0 - money)


def test_the_moment_decides():
    bars = attach_payments(flat(), HOUR, rates([("2026-12-01 08:00", 1e-3)]))
    # In at the open of 08:00: too late for the payment of 08:00. Out at that open: still held at that moment.
    assert run(bars, {7: [market(BUY, 1)]}).metrics.total_funding == 0
    assert run(bars, {6: [market(BUY, 1)], 7: [market(SELL, 1)]}).metrics.total_funding < 0


def test_a_payment_inside_a_long_candle_counts_for_what_is_held_after_the_open():
    bars = attach_payments(flat(4, freq="4h"), pd.Timedelta(hours=4), rates([("2026-12-01 09:00", 1e-3)]))
    assert run(bars, {1: [market(BUY, 1)]}).metrics.total_funding < 0
    assert run(bars, {0: [market(BUY, 1)], 1: [market(SELL, 1)]}).metrics.total_funding == 0


def test_a_dividend_makes_up_for_the_fall_of_the_price():
    """A share falls by its dividend; whoever is long gets it as a special payment, and has lost nothing."""
    bars = flat()
    bars.iloc[12:, :4] = 99.0
    bars = attach_payments(bars, HOUR, rates([("2026-12-01 11:00", -0.01)]))
    long = run(bars, {0: [market(BUY, 10)]})
    assert long.trades[0].gross_pnl == pytest.approx(-10 * SPEC.point_value) and long.metrics.net_pnl == pytest.approx(0.0)


def test_parts_of_a_position_carry_their_own_share():
    bars = attach_payments(flat(), HOUR, rates([("2026-12-01 08:00", 1e-3), ("2026-12-01 16:00", 1e-3)]))
    r = run(bars, {0: [market(BUY, 10)], 9: [market(BUY, 10)], 17: [market(SELL, 5)], 18: [market(SELL, 15)]})
    one = 100.0 * SPEC.point_value * 1e-3
    assert r.metrics.total_funding == pytest.approx(-(10 + 20) * one)
    assert sum(t.funding for t in r.trades) == pytest.approx(r.metrics.total_funding)
    assert r.trades[0].funding == pytest.approx(-30 * one * 5 / 20)
    assert sum(t.net_pnl for t in r.trades) == pytest.approx(r.metrics.net_pnl)
    turned = run(bars, {0: [market(BUY, 10)], 9: [market(SELL, 20)]})
    assert turned.metrics.total_funding == pytest.approx(0.0) and [t.funding for t in turned.trades] == pytest.approx([-10 * one, 10 * one])


def test_without_the_columns_nothing_changes_and_the_fingerprint_tells_them_apart():
    bars, orders = flat(), {0: [market(BUY, 1)], 5: [limit(SELL, 1, 101.0)]}
    plain, none = run(bars, orders), run(attach_payments(bars, HOUR, rates([])), orders)
    assert plain.metrics == none.metrics and plain.metrics.total_funding == 0
    assert plain.fingerprint != run(attach_payments(bars, HOUR, rates([("2026-12-01 08:00", 1e-3)])), orders).fingerprint


def test_payments_do_not_open_a_way_into_the_future():
    rng = np.random.default_rng(3)
    bars = flat(200)
    path = 100 + np.cumsum(rng.normal(0, 0.2, 200))
    bars["open"], bars["close"] = path, path + 0.05
    bars["high"], bars["low"] = bars[["open", "close"]].max(axis=1) + 0.1, bars[["open", "close"]].min(axis=1) - 0.1
    bars = attach_payments(bars, HOUR, rates([(t, rng.normal(0, 1e-4)) for t in pd.date_range("2026-12-01", periods=25, freq="8h")]))

    class Sized(Strategy):
        name, label, params = "sized", "Sized", {}

        def on_bar(self, ctx):
            n = max(1, int(ctx.equity / 10_000))
            return [market(BUY if len(ctx.bars) % 7 else SELL, n)]
    assert lookahead_violations(Sized, bars, SPEC, FREE, [60, 120, 180]) == []


def test_loading_asks_once_and_leaves_the_newest_minutes_open(tmp_path):
    asked = []

    def exchange(url, params):
        asked.append(params)
        first = pd.Timestamp("2026-12-01", tz="UTC")
        rows = [{"fundingTime": int((first + pd.Timedelta(hours=8 * k)).timestamp() * 1000) + 3, "fundingRate": "0.0001"} for k in range(90)]
        rows.append({"fundingTime": int(pd.Timestamp("2026-12-10 01:00", tz="UTC").timestamp() * 1000), "fundingRate": "-0.0055", "rateType": "Special"})
        rows.sort(key=lambda r: r["fundingTime"])
        return [r for r in rows if params["startTime"] <= r["fundingTime"] <= params["endTime"]][:params["limit"]], {}

    now = pd.Timestamp("2026-12-12 00:05", tz="UTC")
    data = RankingData(HistoryStore(tmp_path), exchange, clock=lambda: now.to_pydatetime())
    got, complete = data.payments("KOUSDT", pd.Timestamp("2026-12-05", tz="UTC"), now)
    assert complete and -0.0055 in got.tolist() and got.index[0] == pd.Timestamp("2026-12-05", tz="UTC")
    assert got.index[-1] == pd.Timestamp("2026-12-11 16:00", tz="UTC")       # the one of 00:00 may still be on its way
    n = len(asked)
    data.payments("KOUSDT", pd.Timestamp("2026-12-06", tz="UTC"), now)
    assert len(asked) == n
