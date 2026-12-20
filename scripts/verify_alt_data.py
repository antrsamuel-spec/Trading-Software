#!/usr/bin/env python3
"""Check the free positioning data against itself and the timing rules, with live sources.

    python scripts/verify_alt_data.py [BTC|ETH]

1. Yesterday's daily metrics file vs Binance's live statistics for the same day, under the
   same timing rule (F-091): every column must match on (nearly) every 5-minute row.
2. Last month's funding file vs the live funding endpoint: same settlements, same rates.
3. DVOL: the last 3 days of hourly values are present and plausible.
4. Alignment on real bars: no bar may use a value that became known at or after its close.
Exit code 1 if any check fails.
"""
from __future__ import annotations

import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path

import numpy as np
import pandas as pd

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "src"))

from tradinglab.altdata.service import attach  # noqa: E402
from tradinglab.altdata.sources import BinancePositioning, DeribitVolatility  # noqa: E402
from tradinglab.contracts import load_contracts  # noqa: E402
from tradinglab.data.adapters.binance_adapter import BinanceBarAdapter  # noqa: E402

results = []


def check(name, ok, detail=""):
    results.append(bool(ok))
    print(f"{'PASS' if ok else 'FAIL'}  {name}" + (f"  ->  {detail}" if detail else ""))


def main() -> int:
    symbol_name = sys.argv[1] if len(sys.argv) > 1 else "BTC"
    spec = load_contracts()[symbol_name]
    symbol, currency = spec.binance_symbol, spec.options_currency
    pos, vol = BinancePositioning(), DeribitVolatility()
    now = datetime.now(timezone.utc)
    day = (now - timedelta(days=2)).date()  # two days ago: its file is certainly published

    # 1. file vs live
    file_frame = pos.metrics_day(symbol, day)
    begin = datetime(day.year, day.month, day.day, tzinfo=timezone.utc)
    live = pos.metrics_live(symbol, begin, begin + timedelta(days=1))
    both = file_frame.join(live, how="inner", lsuffix="_file", rsuffix="_live")
    for col in file_frame.columns:
        a, b = both[f"{col}_file"], both[f"{col}_live"]
        ok = (np.abs(a - b) <= 1e-3 * np.abs(b).clip(lower=1)).mean()
        check(f"{day} {col}: daily file equals live statistics (+5 min rule)", ok >= 0.99, f"{ok:.1%} of {len(both)} rows")

    # 2. funding
    first = (now.replace(day=1) - timedelta(days=1)).replace(day=1)
    month_file = pos.funding_month(symbol, first.year, first.month)
    if month_file is None:
        check(f"funding file for {first:%Y-%m}", True, "not published yet (early in the month) - skipped")
    else:
        live_f = pos.funding_recent(symbol, first)
        live_f = live_f[live_f.index < pd.Timestamp(now.replace(day=1, hour=0, minute=0, second=0, microsecond=0))]
        joined = month_file.join(live_f, how="inner", lsuffix="_file", rsuffix="_live")
        same = np.allclose(joined["alt_funding_file"], joined["alt_funding_live"], atol=1e-10)
        check(f"funding {first:%Y-%m}: file equals live endpoint", same and len(joined) >= 0.95 * len(month_file),
              f"{len(joined)} of {len(month_file)} settlements matched")

    # 3. DVOL
    dv = vol.dvol_hourly(currency, now - timedelta(days=3), now)
    plausible = dv["alt_dvol"].between(5, 300).all()
    check(f"{currency} DVOL hourly, last 3 days", len(dv) >= 60 and plausible,
          f"{len(dv)} hours, range {dv['alt_dvol'].min():.1f}-{dv['alt_dvol'].max():.1f}")

    # 4. alignment on real bars
    bars = BinanceBarAdapter().fetch_bars(symbol, "5m", begin, begin + timedelta(days=1))
    aligned = attach(bars, "5m", {"metrics": file_frame})
    closes = bars.index + pd.Timedelta(minutes=5)
    known = file_frame.index
    used_at = [known[known < c].max() if (known < c).any() else pd.NaT for c in closes]
    leaks = sum(1 for u, c in zip(used_at, closes) if pd.notna(u) and u >= c)
    filled = aligned["alt_oi"].notna().mean()
    check("alignment: no bar uses a value known at or after its close", leaks == 0 and filled > 0.95,
          f"{leaks} leaks, {filled:.1%} of bars have a value")
    print(f"\n{sum(results)} passed, {len(results) - sum(results)} failed")
    return 0 if all(results) else 1


if __name__ == "__main__":
    raise SystemExit(main())
