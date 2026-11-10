#!/usr/bin/env python3
"""First real test of the Databento adapter. Needs DATABENTO_API_KEY.

    python scripts/databento_check.py          free checks only (metadata, cost quotes)
    python scripts/databento_check.py --fetch  also downloads small samples (cents)

With --fetch:
  1. two hours of ESZ6 1m bars, compared bar by bar with Yahoo's ESZ26.CME;
  2. ESU6 and ESZ6 hourly bars around the 2026-09-14 roll, stitched by the
     platform's back-adjustment, checked for an artificial gap, and compared with
     the ~67.5-point jump seen in Yahoo's ES=F at that roll.

Every download first gets a cost quote and stops above DATABENTO_MAX_COST_USD.
The key is never printed.
"""
from __future__ import annotations

import argparse
import os
import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "src"))

from tradinglab.contracts import load_contracts  # noqa: E402
from tradinglab.data.adapters.databento_adapter import API_KEY_ENV, DATASET, DatabentoAdapter  # noqa: E402
from tradinglab.data.continuous import back_adjust  # noqa: E402
from tradinglab.data.errors import DataError  # noqa: E402
from tradinglab.data.rolls import front_month_segments  # noqa: E402


def compare_with_yahoo(bars, start, end) -> None:
    import yfinance as yf

    yahoo = yf.download("ESZ26.CME", interval="1m", start=start, end=end, auto_adjust=False,
                        progress=False, threads=False, multi_level_index=False)
    if yahoo.empty:
        print("   Yahoo returned nothing for this window; comparison skipped.")
        return
    yahoo.index = yahoo.index.tz_convert("UTC")
    common = bars.index.intersection(yahoo.index)
    same_close = sum(bars.at[t, "close"] == float(yahoo.at[t, "Close"]) for t in common)
    same_volume = sum(int(bars.at[t, "volume"]) == int(yahoo.at[t, "Volume"]) for t in common)
    print(f"   bars: Databento {len(bars)}, Yahoo {len(yahoo)}, both {len(common)}")
    print(f"   identical close: {same_close}/{len(common)}; identical volume: {same_volume}/{len(common)}")


def main() -> int:
    parser = argparse.ArgumentParser(description="Check the Databento adapter against the real API.")
    parser.add_argument("--fetch", action="store_true", help="download small samples (costs cents)")
    args = parser.parse_args()

    if not os.environ.get(API_KEY_ENV):
        print(f"{API_KEY_ENV} is not set. Set it, open a new terminal, and run this again.")
        return 1
    import databento

    client = databento.Historical(os.environ[API_KEY_ENV])
    adapter = DatabentoAdapter(client=client)
    print("1. Dataset range:", client.metadata.get_dataset_range(dataset=DATASET).get("end"))

    end = (datetime.now(timezone.utc) - timedelta(days=1)).replace(hour=16, minute=0, second=0, microsecond=0)
    while end.weekday() >= 5:
        end -= timedelta(days=1)
    start = end - timedelta(hours=2)
    quote = client.metadata.get_cost(dataset=DATASET, start=start, end=end, symbols=["ESZ6"],
                                     schema="ohlcv-1m", stype_in="raw_symbol")
    print(f"2. Cost quote, 2h of ESZ6 1m bars ending {end:%Y-%m-%d %H:%M} UTC: ${quote:.4f}")
    if not args.fetch:
        print("Free checks passed. Run with --fetch to download the small samples.")
        return 0

    try:
        print("3. Downloading those bars and comparing with Yahoo:")
        sample = adapter.fetch_bars("ESZ26", "1m", start, end)
        compare_with_yahoo(sample, start, end)

        print("4. Back-adjusting the September 2026 roll with real contract data:")
        es = load_contracts()["ES"]
        window_start = datetime(2026, 9, 8, tzinfo=timezone.utc)
        window_end = datetime(2026, 9, 18, tzinfo=timezone.utc)
        segments = front_month_segments(es, window_start, window_end)
        pieces = []
        for position, segment in enumerate(segments):
            piece_start = max(window_start, segment.start) - (timedelta(days=5) if position else timedelta(0))
            pieces.append((segment, adapter.fetch_bars(segment.contract.code, "1h", piece_start,
                                                       min(window_end, segment.end))))
        series, rolls = back_adjust(pieces, es.tick_size)
        for roll in rolls:
            print(f"   {roll.from_contract} -> {roll.to_contract}: adjustment {roll.adjustment_points:+.2f} "
                  f"points, measured on {roll.reference_bar_utc}")
            switch = series.index[series.index >= roll.switch_at_utc][0]
            before = series.index[series.index < roll.switch_at_utc][-1]
            new = pieces[-1][1]
            moved = series.at[switch, "close"] - series.at[before, "close"]
            real = new.at[switch, "close"] - new.at[before, "close"] if before in new.index else float("nan")
            print(f"   move across the switch: series {moved:+.2f}, {roll.to_contract} itself {real:+.2f} "
                  f"({'OK, no artificial gap' if abs(moved - real) < 1e-9 else 'MISMATCH'})")
        print("   Yahoo's ES=F jumped about +67.5 points at its own roll (2026-09-14 15:00 UTC).")
    except DataError as exc:
        print(f"Stopped: {exc}")
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
