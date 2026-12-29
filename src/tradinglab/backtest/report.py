"""Turn backtest results into JSON-ready dicts and CSV."""
from __future__ import annotations

import csv
import io
import math

import pandas as pd

from .engine import BacktestResult
from .evaluation import Fold, SweepRow
from .metrics import SHARPE_ASSUMPTION, drawdown
from .orders import TRADE_CSV_COLUMNS, Trade

ASSUMPTIONS = [
    "Strategies decide after a bar closes; their orders are tried on the NEXT bar. Market orders fill at the next bar's open.",
    "Market orders and triggered stops get the configured slippage against you. Limit orders never slip.",
    "A limit order fills only if price trades THROUGH its level, not when it merely touches it.",
    "If a protective stop and a take-profit level are both inside one bar, the stop is assumed to have hit first.",
    "Commission is charged per contract on every fill (entry and exit).",
    "Funding payments of perpetual contracts, dividends on shares included, are booked on the position held when they are due.",
    "Only completed bars are used; provisional chart bars never enter a backtest.",
    "A position still open on the last bar is closed at that bar's close, with slippage and commission.",
    SHARPE_ASSUMPTION,
]


def _clean(value):
    """JSON has no NaN or infinity."""
    if isinstance(value, float) and not math.isfinite(value):
        return None
    return value


def _clean_dict(data: dict) -> dict:
    return {k: _clean(v) for k, v in data.items()}


def series_points(series: pd.Series) -> list[dict]:
    seconds = series.index.asi8 // 1_000_000_000
    return [{"time": int(t), "value": _clean(float(v))} for t, v in zip(seconds, series.to_numpy())]


def result_summary(result: BacktestResult) -> dict:
    return {"params": result.params, "metrics": _clean_dict(result.metrics.to_dict()),
            "window": {"start": result.equity.index[0].isoformat(), "end": result.equity.index[-1].isoformat()}}


def result_to_dict(result: BacktestResult) -> dict:
    dd = drawdown(result.equity)
    return {
        "fingerprint": result.fingerprint,
        "strategy": result.strategy,
        "params": result.params,
        "symbol": result.symbol,
        "config": result.config.to_dict(),
        "metrics": _clean_dict(result.metrics.to_dict()),
        "trades": [_clean_dict(t.to_dict()) for t in result.trades],
        "equity": series_points(result.equity),
        "drawdown": series_points(dd["drawdown"]),
        "drawdown_pct": series_points(dd["drawdown_pct"]),
        "assumptions": ASSUMPTIONS,
        **_beside(result),
    }


def _beside(result: BacktestResult) -> dict:
    """Buy and hold over the same window with the same capital (item 15), and the splits (item 16)."""
    bench = result.benchmark
    if bench is None:
        return {"splits": result.splits}
    initial = result.config.initial_capital
    fall = drawdown(bench)
    final = float(bench.iloc[-1])
    return {"splits": result.splits, "benchmark": series_points(bench),
            "benchmark_metrics": _clean_dict({"net_pnl": final - initial, "return_pct": (final - initial) / initial * 100.0,
                                              "max_drawdown": float(-fall["drawdown"].min()),
                                              "max_drawdown_pct": float(-fall["drawdown_pct"].min()),
                                              "funding": result.benchmark_funding})}


def trades_to_csv(trades: list[Trade]) -> str:
    buffer = io.StringIO()
    writer = csv.DictWriter(buffer, fieldnames=TRADE_CSV_COLUMNS, lineterminator="\n")
    writer.writeheader()
    for trade in trades:
        writer.writerow(trade.to_dict())
    return buffer.getvalue()


def sweep_to_dict(rows: list[SweepRow], bars: pd.DataFrame, cut: int, rank_by: str, warning: str) -> dict:
    return {
        "mode": "split",
        "warning": warning,
        "rank_by": rank_by,
        "train_window": {"start": bars.index[0].isoformat(), "end": bars.index[cut - 1].isoformat(), "bars": cut},
        "test_window": {"start": bars.index[cut].isoformat(), "end": bars.index[-1].isoformat(),
                        "bars": len(bars) - cut},
        "rows": [{"params": row.params,
                  "in_sample": _clean_dict(row.in_sample.metrics.to_dict()),
                  "out_of_sample": _clean_dict(row.out_of_sample.metrics.to_dict())} for row in rows],
    }


def walk_forward_to_dict(folds: list[Fold], bars: pd.DataFrame, rank_by: str, warning: str) -> dict:
    oos_trades = [t for fold in folds for t in fold.out_of_sample.trades]
    oos_net = sum(fold.out_of_sample.metrics.net_pnl for fold in folds)
    winners = [t for t in oos_trades if t.net_pnl > 0]
    return {
        "mode": "walk_forward",
        "warning": warning,
        "rank_by": rank_by,
        "folds": [{
            "number": f.number,
            "train": {"start": bars.index[f.train_start].isoformat(), "end": bars.index[f.train_end - 1].isoformat()},
            "test": {"start": bars.index[f.train_end].isoformat(), "end": bars.index[f.test_end - 1].isoformat()},
            "chosen": f.chosen,
            "in_sample": _clean_dict(f.in_sample.metrics.to_dict()),
            "out_of_sample": _clean_dict(f.out_of_sample.metrics.to_dict()),
        } for f in folds],
        "combined_out_of_sample": {
            "net_pnl": oos_net,
            "trades": len(oos_trades),
            "win_rate": len(winners) / len(oos_trades) if oos_trades else None,
            "in_sample_net_pnl": sum(f.in_sample.metrics.net_pnl for f in folds),
        },
    }
