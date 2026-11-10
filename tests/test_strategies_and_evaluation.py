"""Example strategies, train/test split, parameter sweep, walk-forward."""
import numpy as np
import pandas as pd
import pytest

from backtest_helpers import config, ohlc_bars, wave_bars
from tradinglab.backtest.engine import run_backtest
from tradinglab.backtest.evaluation import (MAX_COMBINATIONS, OVERFIT_WARNING, expand_grid, parameter_sweep,
                                            run_train_test, split_index, walk_forward)
from tradinglab.backtest.orders import BUY, SELL
from tradinglab.backtest.strategies import STRATEGIES, BreakoutAtrStop, SmaCrossover, make_strategy
from tradinglab.contracts import load_contracts

ES = load_contracts()["ES"]


# ---- strategies ------------------------------------------------------------------
def closes_to_bars(closes):
    return ohlc_bars([(c, c + 0.5, c - 0.5, c) for c in closes])


def test_sma_crossover_signals_on_the_crossing_bar():
    # fast=2, slow=4. Falling then rising: the cross happens on bar 6.
    closes = [10, 9, 8, 7, 6, 9, 12, 13, 13, 13]
    strategy = SmaCrossover(fast=2, slow=4)
    result = run_backtest(closes_to_bars(closes), strategy, ES, config())
    first_index, orders = result.decisions[0]
    # At bar 6: fast mean(9,12)=10.5 > slow mean(7,6,9,12)=8.5; at bar 5: 7.5 < 7.5? no: fast(6,9)=7.5, slow(8,7,6,9)=7.5
    assert first_index == 6
    assert orders[0].side == BUY and orders[0].quantity == 1
    assert result.fills[0].bar_index == 7  # executes at the next open


def test_sma_crossover_reverses_with_double_quantity():
    closes = [10, 9, 8, 7, 6, 9, 12, 13, 13, 9, 6, 4, 4, 4]
    result = run_backtest(closes_to_bars(closes), SmaCrossover(fast=2, slow=4), ES, config())
    sides = [(o.side, o.quantity) for _, orders in result.decisions for o in orders]
    assert sides[:2] == [(BUY, 1), (SELL, 2)]


def test_sma_crossover_rejects_fast_not_below_slow():
    with pytest.raises(ValueError, match="fast must be smaller"):
        SmaCrossover(fast=30, slow=30)


def test_atr_by_hand():
    high = np.array([10.0, 11.0, 12.0, 11.5])
    low = np.array([9.0, 9.5, 10.0, 10.0])
    close = np.array([9.5, 10.5, 11.5, 10.5])
    # True ranges of the last 3 bars: max(1.5, 1.5, 1.0)=1.5; max(2.0, 1.5, 0.5)=2.0; max(1.5, 0, 1.5)=1.5
    assert BreakoutAtrStop.average_true_range(high, low, close, 3) == pytest.approx((1.5 + 2.0 + 1.5) / 3)


def test_breakout_enters_with_atr_stop_distance():
    rows = [(100.0, 101.0, 99.0, 100.0)] * 6 + [(100.0, 104.0, 99.5, 103.5)] + [(103.5, 104.0, 103.0, 103.5)] * 2
    strategy = BreakoutAtrStop(lookback=5, atr_period=3, atr_multiple=2.0)
    result = run_backtest(ohlc_bars(rows), strategy, ES, config())
    index, orders = result.decisions[0]
    assert index == 6 and orders[0].side == BUY
    # TR over bars 4..6: 2.0, 2.0, max(4.5, 4.0, 0.5)=4.5 -> ATR 2.8333; distance x2
    assert orders[0].stop_distance == pytest.approx(2 * (2.0 + 2.0 + 4.5) / 3)


def test_examples_are_labelled_as_examples():
    for cls in STRATEGIES.values():
        assert "(example)" in cls.label
        assert "Not a recommendation" in cls.description


def test_unknown_strategy_and_parameter_messages():
    with pytest.raises(ValueError, match="Unknown strategy"):
        make_strategy("magic")
    with pytest.raises(ValueError, match="unknown parameter"):
        make_strategy("sma_crossover", {"speed": 3})
    with pytest.raises(ValueError, match="between"):
        make_strategy("sma_crossover", {"fast": 1})


def test_backtests_are_reproducible():
    bars = wave_bars(600)
    first = run_backtest(bars, SmaCrossover(fast=5, slow=20), ES, config())
    second = run_backtest(bars, SmaCrossover(fast=5, slow=20), ES, config())
    assert first.fingerprint == second.fingerprint
    assert first.trades == second.trades and first.metrics == second.metrics
    pd.testing.assert_series_equal(first.equity, second.equity)


def test_fingerprint_changes_with_data_params_or_costs():
    bars = wave_bars(300)
    base = run_backtest(bars, SmaCrossover(fast=5, slow=20), ES, config()).fingerprint
    assert run_backtest(bars.iloc[:-1], SmaCrossover(fast=5, slow=20), ES, config()).fingerprint != base
    assert run_backtest(bars, SmaCrossover(fast=6, slow=20), ES, config()).fingerprint != base
    assert run_backtest(bars, SmaCrossover(fast=5, slow=20), ES,
                        config(commission_per_contract_per_side=1.0)).fingerprint != base


# ---- evaluation ------------------------------------------------------------------
def test_split_index_bounds():
    assert split_index(100, 0.7) == 70
    with pytest.raises(ValueError):
        split_index(100, 0.95)


def test_out_of_sample_run_trades_only_after_the_split():
    bars = wave_bars(600)
    train, test, cut = run_train_test(bars, "sma_crossover", {"fast": 5, "slow": 20}, ES, config(), 0.6)
    assert train.equity.index[-1] < bars.index[cut]
    assert test.equity.index[0] == bars.index[cut]
    assert all(pd.Timestamp(f.time) >= bars.index[cut] for f in test.fills)
    assert test.trades  # warmed up on the training part, so it can trade right away


def test_sweep_sorted_by_in_sample_and_reports_both():
    bars = wave_bars(600)
    rows, cut = parameter_sweep(bars, "sma_crossover", {"fast": [3, 5, 8], "slow": [20, 30]}, ES, config(), 0.6)
    scores = [row.in_sample.metrics.net_pnl for row in rows]
    assert scores == sorted(scores, reverse=True)
    assert all(row.out_of_sample.equity.index[0] == bars.index[cut] for row in rows)
    assert "overfits" in OVERFIT_WARNING


def test_sweep_skips_invalid_combinations():
    rows, _ = parameter_sweep(wave_bars(400), "sma_crossover", {"fast": [5, 40], "slow": [20, 30]}, ES, config(), 0.6)
    assert all(row.params["fast"] < row.params["slow"] for row in rows)
    assert len(rows) == 2


def test_grid_size_limit():
    with pytest.raises(ValueError, match="limit"):
        expand_grid({"fast": list(range(2, 12)), "slow": list(range(20, 30))})
    assert len(expand_grid({"a": [1, 2], "b": [3]})) == 2 <= MAX_COMBINATIONS


def test_walk_forward_windows_and_choices():
    bars = wave_bars(700)
    grid = {"fast": [3, 6], "slow": [20, 40]}
    folds = walk_forward(bars, "sma_crossover", grid, ES, config(), folds=3)
    assert len(folds) == 3
    part = len(bars) // 6
    for k, fold in enumerate(folds):
        assert (fold.train_start, fold.train_end, fold.test_end) == (k * part, (k + 3) * part, (k + 4) * part)
        assert fold.out_of_sample.equity.index[0] == bars.index[fold.train_end]
        # The chosen settings really are the best in-sample ones (brute force check).
        best = max(
            (run_backtest(bars.iloc[fold.train_start:fold.train_end], make_strategy("sma_crossover", p), ES, config())
             .metrics.net_pnl for p in expand_grid(grid)))
        assert fold.in_sample.metrics.net_pnl == best
    tests = [(f.train_end, f.test_end) for f in folds]
    assert all(a[1] <= b[0] for a, b in zip(tests, tests[1:]))  # test windows never overlap
