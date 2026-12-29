"""Why the Backtest and Robustness pages showed two different "actual" drawdowns (brief item 17)."""
import numpy as np
import pandas as pd

from tradinglab.backtest.metrics import drawdown
from tradinglab.backtest.robustness import max_drawdown_of_path


def test_candle_by_candle_counts_open_losses_and_trade_by_trade_cannot():
    # One winning trade that was 40 under water on the way: equity 100, 60 while open, 110 once closed.
    equity = pd.Series([100.0, 60.0, 110.0])
    assert float(-drawdown(equity)["drawdown"].min()) == 40.0
    assert max_drawdown_of_path(np.array([10.0]), 100.0) == 0.0
