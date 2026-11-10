"""Fill logic, slippage and commissions. ES: tick 0.25 points, $50 per point, $2.50 per side."""
import pandas as pd
import pytest

from backtest_helpers import Scripted, config, flat_rows, ohlc_bars
from tradinglab.backtest.engine import run_backtest
from tradinglab.backtest.orders import BUY, SELL, limit, market, stop


def run(rows, plan, **cfg):
    bars = ohlc_bars(rows)
    return run_backtest(bars, Scripted(plan), _es(), config(**cfg)), bars


def _es():
    from tradinglab.contracts import load_contracts
    return load_contracts()["ES"]


# ---- timing ----------------------------------------------------------------------
def test_signal_at_close_fills_at_next_bar_open_with_slippage():
    rows = flat_rows(3) + [(101.0, 102.0, 100.5, 101.5)] + flat_rows(2, 101.5)
    result, bars = run(rows, {2: [market(BUY, 1)]})
    fill = result.fills[0]
    assert fill.time == bars.index[3].isoformat()
    assert fill.price == 101.0 + 0.25


def test_sell_slippage_is_against_you():
    rows = flat_rows(2) + [(100.0, 100.5, 99.0, 99.5)] + flat_rows(1, 99.5)
    result, _ = run(rows, {1: [market(SELL, 1)]})
    assert result.fills[0].price == 100.0 - 0.25


@pytest.mark.parametrize("ticks,expected", [(0, 100.0), (1, 100.25), (3, 100.75)])
def test_slippage_ticks_configurable(ticks, expected):
    result, _ = run(flat_rows(4), {0: [market(BUY, 1)]}, slippage_ticks=ticks)
    assert result.fills[0].price == expected


def test_orders_on_last_bar_never_fill():
    result, _ = run(flat_rows(3), {2: [market(BUY, 1)]})
    assert result.fills == []


def test_unfilled_order_expires_after_one_bar():
    rows = flat_rows(2) + [(100.0, 100.5, 99.5, 100.0), (100.0, 100.5, 95.0, 96.0)]
    result, _ = run(rows, {1: [limit(BUY, 1, 99.0)]})  # tried on bar 2 only
    assert result.fills == []


# ---- limit orders: must trade THROUGH --------------------------------------------
def test_buy_limit_touching_level_does_not_fill():
    rows = flat_rows(1) + [(100.0, 100.5, 99.0, 99.5)] + flat_rows(1)
    result, _ = run(rows, {0: [limit(BUY, 1, 99.0)]})
    assert result.fills == []


def test_buy_limit_trading_through_fills_at_limit_without_slippage():
    rows = flat_rows(1) + [(100.0, 100.5, 98.75, 99.5)] + flat_rows(1)
    result, _ = run(rows, {0: [limit(BUY, 1, 99.0)]})
    assert result.fills[0].price == 99.0
    assert result.fills[0].slippage_cost == 0.0


def test_buy_limit_gap_below_fills_at_open():
    rows = flat_rows(1) + [(98.0, 98.5, 97.5, 98.0)] + flat_rows(1)
    result, _ = run(rows, {0: [limit(BUY, 1, 99.0)]})
    assert result.fills[0].price == 98.0


def test_sell_limit_touch_vs_through():
    touch = flat_rows(1) + [(100.0, 101.0, 99.5, 100.5)] + flat_rows(1)
    through = flat_rows(1) + [(100.0, 101.25, 99.5, 100.5)] + flat_rows(1)
    assert run(touch, {0: [limit(SELL, 1, 101.0)]})[0].fills == []
    assert run(through, {0: [limit(SELL, 1, 101.0)]})[0].fills[0].price == 101.0


# ---- stop orders ---------------------------------------------------------------------
def test_buy_stop_triggers_on_touch_and_slips():
    rows = flat_rows(1) + [(100.0, 105.0, 99.5, 104.0)] + flat_rows(1)
    result, _ = run(rows, {0: [stop(BUY, 1, 105.0)]})
    assert result.fills[0].price == 105.25


def test_buy_stop_gap_above_fills_at_open_plus_slippage():
    rows = flat_rows(1) + [(106.0, 107.0, 105.5, 106.5)] + flat_rows(1)
    result, _ = run(rows, {0: [stop(BUY, 1, 105.0)]})
    assert result.fills[0].price == 106.25


# ---- protective stops ----------------------------------------------------------------
def test_protective_stop_same_bar_after_market_entry():
    rows = flat_rows(1) + [(100.0, 100.5, 98.0, 99.0)] + flat_rows(1, 99.0)
    result, _ = run(rows, {0: [market(BUY, 1, stop_distance=2.0)]})
    entry, exit_ = result.fills
    assert entry.price == 100.25
    assert exit_.kind == "protective_stop"
    assert exit_.price == 100.25 - 2.0 - 0.25  # stop at 98.25, minus one tick slippage


def test_protective_stop_gap_through_fills_at_open():
    rows = flat_rows(1) + [(100.0, 100.5, 99.5, 100.0), (97.0, 97.5, 96.5, 97.0)]
    result, _ = run(rows, {0: [market(BUY, 1, stop_distance=2.0)]})
    assert result.fills[-1].price == 97.0 - 0.25


def test_stop_assumed_before_take_profit_in_same_bar():
    rows = flat_rows(1) + [(100.0, 100.5, 99.75, 100.0), (100.0, 104.0, 97.0, 101.0)] + flat_rows(1, 101.0)
    plan = {0: [market(BUY, 1, stop_distance=2.0)], 1: [limit(SELL, 1, 103.0, reduce_only=True)]}
    result, _ = run(rows, plan)
    assert [f.kind for f in result.fills] == ["market", "protective_stop"]
    assert result.trades[0].exit_reason == "protective stop"


def test_stop_order_beats_limit_order_when_both_inside_one_bar():
    """Exit orders, not the attached stop: a stop-loss and a take-profit both reachable in one bar."""
    rows = flat_rows(1) + [(100.0, 100.5, 99.75, 100.0), (100.0, 104.0, 97.0, 101.0)] + flat_rows(1, 101.0)
    plan = {0: [market(BUY, 1)],
            1: [limit(SELL, 1, 103.0, reduce_only=True), stop(SELL, 1, 98.0, reduce_only=True)]}
    result, _ = run(rows, plan)
    assert [f.kind for f in result.fills] == ["market", "stop"]
    assert result.fills[1].price == 98.0 - 0.25


def test_protective_stop_lands_on_the_tick_grid_away_from_entry():
    """ES trades in 0.25 steps; a stop at entry - 2.1 must not create a 98.15 fill."""
    rows = flat_rows(1) + [(100.0, 100.5, 97.0, 99.0)] + flat_rows(1, 99.0)
    result, _ = run(rows, {0: [market(BUY, 1, stop_distance=2.1)]})
    # Entry 100.25; raw stop 98.15 rounds DOWN to 98.00; fill 98.00 - one tick slippage.
    assert result.fills[1].price == 97.75


def test_short_stop_rounds_up_and_all_fills_are_on_grid():
    rows = flat_rows(1) + [(100.0, 103.0, 99.5, 101.0)] + flat_rows(1, 101.0)
    result, _ = run(rows, {0: [market(SELL, 1, stop_distance=1.3)]})
    # Entry 99.75; raw stop 101.05 rounds UP to 101.25; fill +0.25 slippage.
    assert result.fills[1].price == 101.5
    assert all((f.price / 0.25).is_integer() for f in result.fills)


def test_off_grid_order_prices_snap_pessimistically():
    from tradinglab.backtest.engine import to_tick

    assert to_tick(99.1, 0.25, "down") == 99.0
    assert to_tick(99.1, 0.25, "up") == 99.25
    assert to_tick(7779.25, 0.25, "down") == 7779.25  # already on the grid: unchanged
    # A buy limit at 99.1 behaves like 99.00, so a low of 99.0 (touch) does not fill it.
    rows = flat_rows(1) + [(100.0, 100.5, 99.0, 99.5)] + flat_rows(1)
    assert run(rows, {0: [limit(BUY, 1, 99.1)]})[0].fills == []


def test_short_protective_stop():
    rows = flat_rows(1) + [(100.0, 102.5, 99.5, 101.0)] + flat_rows(1)
    result, _ = run(rows, {0: [market(SELL, 1, stop_distance=2.0)]})
    assert result.fills[1].price == 99.75 + 2.0 + 0.25


# ---- position accounting -------------------------------------------------------------
def test_round_trip_pnl_and_commission_by_hand():
    rows = flat_rows(1) + [(100.0, 100.5, 99.5, 100.0)] + [(110.0, 110.5, 109.5, 110.0)] + flat_rows(1, 110.0)
    result, _ = run(rows, {0: [market(BUY, 1)], 1: [market(SELL, 1)]})
    trade = result.trades[0]
    assert trade.entry_price == 100.25 and trade.exit_price == 109.75
    assert trade.gross_pnl == (109.75 - 100.25) * 50  # 475.00
    assert trade.commission == 2 * 2.5               # one contract, two sides
    assert trade.net_pnl == 470.0
    assert result.metrics.total_commission == 5.0
    assert result.metrics.total_slippage == 2 * 0.25 * 50


def test_commission_scales_with_contracts():
    rows = flat_rows(4)
    result, _ = run(rows, {0: [market(BUY, 3)], 1: [market(SELL, 3)]}, commission_per_contract_per_side=1.0)
    assert result.trades[0].commission == 6.0
    assert result.metrics.total_commission == 6.0


def test_reversal_closes_then_opens():
    rows = flat_rows(5)
    result, _ = run(rows, {0: [market(BUY, 1)], 1: [market(SELL, 2)], 2: [market(BUY, 1)]})
    assert len(result.trades) == 2
    assert [t.direction for t in result.trades] == ["long", "short"]
    assert result.fills[1].commission == 2 * 2.5


def test_reduce_only_never_opens_a_position():
    result, _ = run(flat_rows(4), {0: [market(SELL, 1, reduce_only=True)]})
    assert result.fills == []


def test_reduce_only_is_clipped_to_position():
    result, _ = run(flat_rows(5), {0: [market(BUY, 1)], 1: [market(SELL, 3, reduce_only=True)]})
    assert result.fills[1].quantity == 1
    assert result.position.iloc[-1] == 0


def test_close_at_end_and_cash_reconciles():
    rows = flat_rows(2) + [(100.0, 101.0, 99.0, 100.5), (100.5, 102.0, 100.0, 101.5)]
    result, _ = run(rows, {0: [market(BUY, 2)]}, close_at_end=True)
    last = result.fills[-1]
    assert last.kind == "end_of_data" and last.price == 101.5 - 0.25
    assert result.position.iloc[-1] == 0
    assert sum(t.net_pnl for t in result.trades) == pytest.approx(result.metrics.net_pnl)


def test_equity_marked_to_market_each_bar():
    rows = flat_rows(1) + [(100.0, 100.5, 99.5, 100.0), (100.0, 102.5, 99.5, 102.0)]
    result, _ = run(rows, {0: [market(BUY, 1)]})
    # Bar 2 close 102.0, entry 100.25, minus $2.50 entry commission.
    assert result.equity.iloc[2] == pytest.approx(100_000 + (102.0 - 100.25) * 50 - 2.5)


def test_no_orders_before_trade_start():
    bars = ohlc_bars(flat_rows(10))
    plan = {i: [market(BUY, 1)] for i in range(10)}
    result = run_backtest(bars, Scripted(plan), _es(), config(), trade_start=5)
    assert result.fills[0].bar_index == 6
    assert result.equity.index[0] == bars.index[5]


def test_strategy_returning_wrong_type_is_rejected():
    class Bad(Scripted):
        def on_bar(self, ctx):
            return ["buy please"]

    with pytest.raises(TypeError, match="Order objects"):
        run_backtest(ohlc_bars(flat_rows(3)), Bad({}), _es(), config())


def test_invalid_orders_raise_clear_errors():
    with pytest.raises(ValueError, match="positive whole number"):
        market(BUY, 0)
    with pytest.raises(ValueError, match="needs a price"):
        from tradinglab.backtest.orders import Order
        Order(BUY, 1, "limit")
