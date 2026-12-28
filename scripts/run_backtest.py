#!/usr/bin/env python3
"""Run a full backtest from the command line, through exactly the same code as the app. Not advice.

    python scripts/run_backtest.py --symbol ES --interval 5m --days 20 \\
        --strategy sma_crossover --param fast=10 --param slow=30 --csv trades.csv --check-repro
    python scripts/run_backtest.py --symbol BTC --interval 15m --days 3 --strategy stacked_imbalance
    python scripts/run_backtest.py --strategy builder:example-rsi-pullback --symbol ES --days 20

Any strategy the app knows works here: built-in, order flow (BTC, ETH) and saved
builder strategies ("builder:<id>"; their own risk settings apply). With --start
and --end (UTC) the data window is pinned, so a result from the app can be
reproduced exactly: the fingerprints match. --check-repro runs twice and fails
unless both runs are identical.
"""
from __future__ import annotations

import argparse
import sys
from pathlib import Path
from types import SimpleNamespace

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "src"))

from tradinglab.api.app import DEFAULT_LOOKBACK_DAYS, build_default_service, build_default_trade_service  # noqa: E402
from tradinglab.api.backtest_routes import BacktestRequest, _config, _load_any, _risk  # noqa: E402
from tradinglab.backtest.config import load_execution_config  # noqa: E402
from tradinglab.backtest.engine import run_backtest  # noqa: E402
from tradinglab.backtest.evaluation import build_strategy  # noqa: E402
from tradinglab.backtest.ranking_data import RankingData  # noqa: E402
from tradinglab.backtest.report import ASSUMPTIONS, trades_to_csv  # noqa: E402
from tradinglab.backtest.risk import RiskConfig  # noqa: E402
from tradinglab.contracts import get_contract  # noqa: E402
from tradinglab.data.errors import DataError  # noqa: E402
from tradinglab.data.history import HistoryStore  # noqa: E402
from tradinglab.settings import cache_root  # noqa: E402


def parse_pairs(items: list[str], numeric: bool = True) -> dict:
    out = {}
    for item in items:
        name, _, value = item.partition("=")
        if not value:
            raise SystemExit(f"expected name=value, got {item!r}")
        out[name] = float(value) if numeric else value
    return out


def run(args, state) -> tuple:
    service = state.service
    spec = get_contract(service.contracts, args.symbol)
    risk = None
    if args.risk:
        raw = parse_pairs(args.risk, numeric=False)
        defaults = RiskConfig().to_dict()
        risk = {k: (type(defaults[k])(v) if k in defaults and not isinstance(defaults[k], str) else v) for k, v in raw.items()}
    request = BacktestRequest(symbol=args.symbol, interval=args.interval, source=args.source or spec.default_source,
                              days=args.days, start=args.start, end=args.end, strategy=args.strategy,
                              params=parse_pairs(args.param), commission=args.commission,
                              commission_rate=args.commission_rate, slippage_ticks=args.slippage_ticks, risk=risk)
    config = _config(state.execution_config, request)
    spec, data, bars = _load_any(state, request, DEFAULT_LOOKBACK_DAYS)
    strategy = build_strategy(request.strategy, request.params, spec, _risk(request))
    return request, spec, data, bars, config, strategy, run_backtest(bars, strategy, spec, config)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--symbol", default="ES")
    parser.add_argument("--interval", default="5m", choices=["1m", "5m", "15m", "30m", "1h", "2h", "4h", "1d"])
    parser.add_argument("--source", help="default: the symbol's default source")
    parser.add_argument("--days", type=int)
    parser.add_argument("--start", help="UTC start, e.g. 2026-11-02T00:00:00Z (with --end)")
    parser.add_argument("--end", help="UTC end")
    parser.add_argument("--strategy", default="sma_crossover", help="built-in name or builder:<id>")
    parser.add_argument("--param", action="append", default=[], help="name=value; repeatable")
    parser.add_argument("--risk", action="append", default=[], help="risk setting name=value, e.g. stop_mode=atr; repeatable")
    parser.add_argument("--commission", type=float, help="dollars per contract per side (CME)")
    parser.add_argument("--commission-rate", type=float, help="fraction of value per side (crypto), e.g. 0.0005")
    parser.add_argument("--slippage-ticks", type=float)
    parser.add_argument("--csv", type=Path, help="write the trade list here")
    parser.add_argument("--check-repro", action="store_true", help="run twice and require identical results")
    args = parser.parse_args()

    service = build_default_service()
    state = SimpleNamespace(service=service, trade_service=build_default_trade_service(), execution_config=load_execution_config(),
                            ranking_data=RankingData(HistoryStore(cache_root() / "history"), clock=service.clock))   # funding payments (D-146)
    try:
        request, spec, data, bars, config, strategy, result = run(args, state)
    except (DataError, ValueError) as exc:
        print(f"ERROR: {exc}")
        return 2
    print(f"{strategy.label} on {request.symbol} {request.interval} from {request.source}")
    print(f"Data: {len(bars)} bars, {bars.index[0]} to {bars.index[-1]}")
    print(f"Params: {result.params}")
    print(f"Risk: {strategy.risk.to_dict() if getattr(strategy, 'risk', None) else 'none'}")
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
        again = run_backtest(bars, build_strategy(request.strategy, request.params, spec, _risk(request)), spec, config)
        same = (again.fingerprint == result.fingerprint and again.metrics == result.metrics
                and again.trades == result.trades and again.equity.equals(result.equity))
        print(f"\nReproducibility: {'IDENTICAL' if same else 'DIFFERENT'} across two runs")
        if not same:
            return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
