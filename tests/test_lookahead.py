"""The look-ahead guard. These tests must FAIL if a strategy can see future bars."""
import numpy as np
import pandas as pd
import pytest

from backtest_helpers import Scripted, config, wave_bars
from tradinglab.backtest.context import BarView
from tradinglab.backtest.engine import run_backtest
from tradinglab.backtest.lookahead import lookahead_violations
from tradinglab.backtest.orders import BUY, SELL, market
from tradinglab.backtest.strategies import BreakoutAtrStop, SmaCrossover
from tradinglab.backtest.strategy import Strategy
from tradinglab.contracts import load_contracts

ES = load_contracts()["ES"]
CUTS = [60, 151, 237, 301, 388, 450, 523]


def test_strategy_sees_exactly_bars_up_to_current():
    bars = wave_bars(50)
    strategy = Scripted({})
    run_backtest(bars, strategy, ES, config())
    assert strategy.seen_lengths == list(range(1, 51))


def test_last_visible_bar_is_the_current_bar():
    bars = wave_bars(30)
    seen = []

    class Recorder(Scripted):
        def on_bar(self, ctx):
            seen.append(int(ctx.bars.time[-1]))
            return []

    run_backtest(bars, Recorder({}), ES, config())
    assert seen == list(bars.index.asi8)


def test_reading_past_the_current_bar_raises():
    class Peeker(Scripted):
        def on_bar(self, ctx):
            return [ctx.bars.close[len(ctx.bars)]]  # one past the end

    with pytest.raises(IndexError):
        run_backtest(wave_bars(20), Peeker({}), ES, config())


def test_bar_arrays_cannot_be_modified():
    class Writer(Scripted):
        def on_bar(self, ctx):
            ctx.bars.close[-1] = 0.0
            return []

    with pytest.raises(ValueError):
        run_backtest(wave_bars(5), Writer({}), ES, config())


def _view(length=2):
    arrays = {k: np.arange(5, dtype="float64") for k in ("time", "open", "high", "low", "close", "volume")}
    for array in arrays.values():
        array.flags.writeable = False
    return BarView(arrays, length), arrays


def test_bar_view_attributes_cannot_be_replaced():
    view, _ = _view()
    with pytest.raises(AttributeError):
        view.close = np.ones(3)


def test_nothing_handed_to_a_strategy_points_at_the_full_arrays():
    """A plain NumPy slice would expose every bar through `.base` (F-015)."""
    view, arrays = _view(length=2)
    for piece in (view.close[:], view.close[-2:], np.asarray(view.close), view.close.to_numpy()):
        assert not np.shares_memory(piece, arrays["close"])
        assert len(piece) == 2
    assert not hasattr(view.close, "base")


def test_series_view_negative_indexing_is_relative_to_the_current_bar():
    view, _ = _view(length=3)
    assert view.close[-1] == 2.0
    assert list(view.close[-2:]) == [1.0, 2.0]
    with pytest.raises(IndexError):
        view.close[3]
    with pytest.raises(IndexError):
        view.close[-4]


@pytest.mark.parametrize("make", [
    lambda: SmaCrossover(fast=5, slow=20),
    lambda: BreakoutAtrStop(lookback=10, atr_period=7, atr_multiple=1.5),
])
def test_example_strategies_pass_the_lookahead_check(make):
    bars = wave_bars(600)
    assert run_backtest(bars, make(), ES, config()).trades, "the test needs a strategy that trades"
    assert lookahead_violations(make, bars, ES, config(), CUTS) == []


class FutureReader(Strategy):
    """Trades on the NEXT bar's close whenever the engine lets it see one."""

    name, label = "future_reader", "Future reader"

    def on_bar(self, ctx):
        close = ctx.bars.close
        visible_after_current = len(close) - (ctx.index + 1)
        if visible_after_current <= 0:
            return []
        tomorrow, today = close[ctx.index + 1], close[ctx.index]
        if tomorrow > today and ctx.position <= 0:
            return [market(BUY, 1 - ctx.position)]
        if tomorrow < today and ctx.position >= 0:
            return [market(SELL, 1 + ctx.position)]
        return []


def test_lookahead_check_catches_an_engine_that_leaks_future_bars(monkeypatch):
    """Negative control: if the engine showed the whole series, the check must fail.

    The leak is simulated by making every BarView span all bars while the
    context still reports the true current index.
    """
    import tradinglab.backtest.engine as engine

    class LeakyBarView(BarView):
        def __init__(self, arrays, length):
            super().__init__(arrays, len(arrays["close"]))

    class LeakyContext(engine.Context):
        @property
        def index(self):
            return self._true_index

    def leaky_context(bars, position, average, stop_level, equity, params):
        ctx = LeakyContext(bars, position, average, stop_level, equity, params)
        object.__setattr__(ctx, "_true_index", leaky_context.counter)
        leaky_context.counter += 1
        return ctx

    def run_with_leak(*args, **kwargs):
        leaky_context.counter = 0
        return original_run(*args, **kwargs)

    original_run = engine.run_backtest
    monkeypatch.setattr(engine, "BarView", LeakyBarView)
    monkeypatch.setattr(engine, "Context", leaky_context)
    import tradinglab.backtest.lookahead as lookahead
    monkeypatch.setattr(lookahead, "run_backtest", run_with_leak)

    bars = wave_bars(600)
    leaked = run_with_leak(bars, FutureReader(), ES, config())
    assert leaked.trades, "the leak must actually be used"
    problems = lookahead_violations(lambda: FutureReader(), bars, ES, config(), CUTS)
    assert problems, "the look-ahead check failed to detect future bars leaking through the engine"

    # A cut where removing the future changes nothing visible (no decision just
    # before it), so only the mirrored run can expose the leak (F-016).
    decided = {i for i, _ in leaked.decisions}
    close = bars["close"].to_numpy()
    quiet_cut = next(c for c in range(50, 550) if (c - 1) not in decided and close[c] != close[c - 1])
    truncated_only = dict(run_with_leak(bars.iloc[:quiet_cut], FutureReader(), ES, config()).decisions)
    assert all(dict(leaked.decisions).get(i, ()) == truncated_only.get(i, ()) for i in range(quiet_cut)), \
        "this cut should be invisible to truncation alone"
    assert lookahead_violations(lambda: FutureReader(), bars, ES, config(), [quiet_cut]), \
        "mirroring must expose a leak that truncation cannot"


def test_mirror_reflects_only_bars_after_the_cut():
    from tradinglab.backtest.lookahead import mirror_after

    bars = wave_bars(10)
    mirrored = mirror_after(bars, 6)
    pd.testing.assert_frame_equal(mirrored.iloc[:6], bars.iloc[:6])
    pivot = 2 * bars["close"].iloc[5]
    assert mirrored["close"].iloc[7] == pivot - bars["close"].iloc[7]
    assert (mirrored["high"] >= mirrored["low"]).all()


def test_future_reader_cannot_see_the_future_in_the_real_engine():
    result = run_backtest(wave_bars(300), FutureReader(), ES, config())
    assert result.decisions == [] and result.trades == []
