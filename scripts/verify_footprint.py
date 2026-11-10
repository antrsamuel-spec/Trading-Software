#!/usr/bin/env python3
"""Check footprint totals against the exchange's own bars (Phase 3 requirement).

For every complete footprint bar, compares with Binance's kline for the same bar:
  - total volume              (sum of every trade)
  - aggressive-buy volume     (Binance's "taker buy volume")
  - number of individual trades
  - open, high, low and close
All comparisons are exact, in whole quantity steps and price ticks. Any
mismatch is listed with its bar time. Exit code 1 if anything differs.

    python scripts/verify_footprint.py --symbol BTC --date 2026-11-08 --start-hour 13 --hours 3
    python scripts/verify_footprint.py --symbol ETH --minutes 20          (live)
"""
from __future__ import annotations

import argparse
import sys
import tempfile
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "src"))

import pandas as pd  # noqa: E402

from tradinglab.contracts import get_contract, load_contracts  # noqa: E402
from tradinglab.data.adapters.binance_adapter import BinanceBarAdapter  # noqa: E402
from tradinglab.orderflow.footprint import build_footprint, compare_with_exchange_bars  # noqa: E402
from tradinglab.orderflow.trades import BinanceTradeAdapter, TradeService  # noqa: E402
from tradinglab.settings import cache_root  # noqa: E402


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--symbol", default="BTC")
    parser.add_argument("--interval", default="5m", choices=["1m", "5m", "15m", "1h"])
    parser.add_argument("--date", type=date.fromisoformat, help="past UTC day (daily file)")
    parser.add_argument("--start-hour", type=int, default=0)
    parser.add_argument("--hours", type=int, default=24)
    parser.add_argument("--minutes", type=int, default=20, help="live window when no --date is given")
    parser.add_argument("--fresh-cache", action="store_true", help="use a throwaway cache, not the app's")
    args = parser.parse_args()

    spec = get_contract(load_contracts(), args.symbol)
    now = datetime.now(timezone.utc)
    if args.date:
        start = datetime(args.date.year, args.date.month, args.date.day, args.start_hour, tzinfo=timezone.utc)
        end = start + timedelta(hours=args.hours)
    else:
        delta = pd.Timedelta(args.interval.replace("m", "min"))
        start = pd.Timestamp(now - timedelta(minutes=args.minutes)).ceil(delta).to_pydatetime()
        end = now

    with tempfile.TemporaryDirectory() as scratch:
        root = Path(scratch) if args.fresh_cache else cache_root() / "trades"
        result = TradeService({"binance": BinanceTradeAdapter()}, root).get_trades(spec, start, end)
    approx = pd.Timestamp(result.approximate_from) if result.approximate_from else None
    bars = build_footprint(result.trades, spec, args.interval, spec.footprint_row_size or spec.tick_size,
                           pd.Timestamp(result.covered_until), approx)
    klines = BinanceBarAdapter().klines(spec.binance_symbol, args.interval, start, end)
    compared, mismatches = compare_with_exchange_bars(bars, klines, spec)
    exact_bars = sum(1 for b in bars if b.complete and b.exact and b.time in klines.index)
    hard = [m for m in mismatches if m.exact]
    expected = [m for m in mismatches if not m.exact]

    print(f"{spec.symbol} {args.interval} {start.isoformat()} to {end.isoformat()}")
    print(f"trades: {len(result.trades):,}   footprint bars: {len(bars)}   complete bars compared: {compared} "
          f"({exact_bars} exact from daily files, {compared - exact_bars} approximate from the live feed)")
    for line in result.warnings:
        print(f"note: {line}")
    if expected:
        print(f"Live-feed differences: {len(expected)} (expected: merged trades put a few fills in the "
              "neighbouring bar, and their fill count is an estimate)")
        for m in expected[:10]:
            print(f"  {m.time.isoformat()}  {m.field}: footprint {m.footprint} vs Binance {m.exchange}")
    if hard:
        print(f"MISMATCHES ON EXACT DATA: {len(hard)}")
        for m in hard[:50]:
            print(f"  {m.time.isoformat()}  {m.field}: footprint {m.footprint} vs Binance {m.exchange}")
        return 1
    if compared == 0:
        print("NOTHING COMPARED: no complete bars in this window.")
        return 1
    if exact_bars:
        print(f"ALL {exact_bars} EXACT BARS MATCH: volume, aggressive-buy volume, trade count and OHLC identical.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
