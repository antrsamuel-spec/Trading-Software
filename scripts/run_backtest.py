#!/usr/bin/env python3
"""Run a full backtest from the command line. Example strategies only; not advice.

    python scripts/run_backtest.py --symbol ES --interval 5m --days 20 \
        --strategy sma_crossover --param fast=10 --param slow=30 --csv trades.csv --check-repro

Prints the data window, metrics, assumptions and the run's fingerprint. With
--check-repro the same backtest runs twice on the same bars and the script
fails unless both runs match exactly.
"""
from __future__ import annotations

import argparse
import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "src"))

from tradinglab.api.app import build_default_service  # noqa: E402
from tradinglab.backtest.config import load_execution_config  # noqa: E402
from tradinglab.backtest.engine import run_backtest  # noqa: E402
from tradinglab.backtest.report import ASSUMPTIONS, trades_to_csv  # noqa: E402
from tradinglab.backtest.strategies import STRATEGIES, make_strategy  # noqa: E402
from tradinglab.contracts import get_contract  # noqa: E402


def parse_params(items: list[str]) -> dict:
    params = {}
    for item in items:
        name, _, value = item.partition("=")
        if not value:
            raise SystemExit(f"--param needs name=value, got {item!r}")
        params[name] = float(value)
    return params


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--symbol", default="ES")
    parser.add_argument("--interval", default="5m", choices=["1m", "5m", "15m", "1h"])
    parser.add_argument("--source", default="yfinance")
    parser.add_argument("--days", type=int, default=20)
    parser.add_argument("--strategy", default="sma_crossover", choices=list(STRATEGIES))
    parser.add_argument("--param", action="append", default=[], help="name=value; repeatable")
    parser.add_argument("--commission", type=float)
    parser.add_argument("--slippage-ticks", type=float)
    parser.add_argument("--csv", type=Path, help="write the trade list here")
    parser.add_argument("--check-repro", action="store_true", help="run twice and require identical results")
    args = parser.parse_args()

    service = build_default_service()
    spec = get_contract(service.contracts, args.symbol)
    config = load_execution_config().with_overrides(
        commission_per_contract_per_side=args.commission, slippage_ticks=args.slippage_ticks)
    now = datetime.now(timezone.utc)
    data = service.get_bars(args.symbol, args.interval, args.source, now - timedelta(days=args.days), now)
    bars = data.bars
    strategy = make_strategy(args.strategy, parse_params(args.param))

    result = run_backtest(bars, strategy, spec, config)
    print(f"{strategy.label} on {args.symbol} {args.interval} from {args.source}")
    print(f"Data: {len(bars)} bars, {bars.index[0]} to {bars.index[-1]}")
    print(f"Params: {result.params}")
    print(f"Execution: {config.to_dict()}")
    print("\nMetrics:")
    for key, value in result.metrics.to_dict().items():
        print(f"  {key:>20}: {value:,.4f}" if isinstance(value, float) else f"  {key:>20}: {value}")
    print(f"\nFingerprint: {result.fingerprint}")
    for warning in data.warnings:
        print(f"WARNING: {warning}")
    print("\nAssumptions:")
    for line in ASSUMPTIONS:
        print(f"  - {line}")

    if args.csv:
        args.csv.write_text(trades_to_csv(result.trades), encoding="utf-8")
        print(f"\nWrote {len(result.trades)} trades to {args.csv}")

    if args.check_repro:
        again = run_backtest(bars, make_strategy(args.strategy, parse_params(args.param)), spec, config)
        same = (again.fingerprint == result.fingerprint and again.metrics == result.metrics
                and again.trades == result.trades and again.equity.equals(result.equity))
        print(f"\nReproducibility: {'IDENTICAL' if same else 'DIFFERENT'} across two runs")
        if not same:
            return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
