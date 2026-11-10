#!/usr/bin/env python3
"""Live check against Yahoo (needs network). Not part of the unit tests.

Uses a throwaway cache, so results reflect the provider rather than old files.
Exits non-zero if any check fails. Run: python scripts/smoke_live.py
"""
from __future__ import annotations

import sys
import tempfile
from datetime import datetime, timedelta, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "src"))

from tradinglab.contracts import load_contracts  # noqa: E402
from tradinglab.data.adapters.yfinance_adapter import YFinanceAdapter  # noqa: E402
from tradinglab.data.cache import BarCache  # noqa: E402
from tradinglab.data.errors import DataLimitExceeded  # noqa: E402
from tradinglab.data.service import MarketDataService  # noqa: E402
from tradinglab.freshness import assess  # noqa: E402

LOOKBACK = {"1m": 20, "5m": 58, "15m": 58, "1h": 700}


def main() -> int:
    failures = 0
    contracts = load_contracts()
    with tempfile.TemporaryDirectory() as directory:
        service = MarketDataService(contracts, {"yfinance": YFinanceAdapter()}, BarCache(Path(directory)))
        now = datetime.now(timezone.utc)
        print(f"Run at {now.isoformat()}")
        for interval, days in LOOKBACK.items():
            start = now - timedelta(days=days)
            first = service.get_bars("ES", interval, "yfinance", start, now)
            second = service.get_bars("ES", interval, "yfinance", start, now)
            freshness = assess(first.as_of, datetime.now(timezone.utc), contracts["ES"].session)
            bars = first.bars
            ordered = bars.index.is_monotonic_increasing and bars.index.is_unique
            utc = str(bars.index.tz) == "UTC"
            cached = second.stats.provider_calls == 0
            passed = ordered and utc and cached and not bars.empty
            failures += not passed
            print(f"{interval:>3}: {'PASS' if passed else 'FAIL'} rows={len(bars)} "
                  f"first={bars.index[0]} last={bars.index[-1]} ordered={ordered} utc={utc} "
                  f"second_request_provider_calls={second.stats.provider_calls} "
                  f"freshness={freshness.status} staleness={freshness.staleness_minutes}min")
        try:
            service.get_bars("ES", "1m", "yfinance", now - timedelta(days=45), now)
            print("limit: FAIL no error raised for a 45-day 1m request")
            failures += 1
        except DataLimitExceeded as exc:
            print(f"limit: PASS {exc}")
    print("ALL PASSED" if not failures else f"{failures} FAILED")
    return 1 if failures else 0


if __name__ == "__main__":
    raise SystemExit(main())
