#!/usr/bin/env python3
"""Compare bars served by the running app with a separate direct Yahoo download.

The direct download bypasses this project's adapter, cache and API, so a bug in
any of those shows up as a mismatch. It also recomputes each bar's session by
hand from US/Central wall-clock time, without using sessions.py.

Usage: python scripts/verify_against_provider.py [base_url]
"""
from __future__ import annotations

import json
import sys
import urllib.request
from datetime import datetime, timedelta, timezone
from zoneinfo import ZoneInfo

import yfinance as yf

BASE = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:8000"
CHECK = {"5m": 5, "15m": 15, "1h": 60}
CENTRAL = ZoneInfo("America/Chicago")
# Yahoo's newest rows are still moving; compare only bars comfortably in the past.
SETTLE = timedelta(minutes=45)


def expected_session(bar_open: datetime) -> str:
    local = bar_open.astimezone(CENTRAL)
    minutes = local.hour * 60 + local.minute
    if local.weekday() <= 4 and 8 * 60 + 30 <= minutes < 15 * 60:
        return "rth"
    if 16 * 60 <= minutes < 17 * 60:
        return "closed"
    return "eth"


def main() -> int:
    failures = 0
    now = datetime.now(timezone.utc)
    for interval, _minutes in CHECK.items():
        with urllib.request.urlopen(f"{BASE}/api/bars?symbol=ES&interval={interval}&days=7") as response:
            served = json.load(response)["bars"]
        raw = yf.download("ES=F", interval=interval, start=now - timedelta(days=7), end=now,
                          auto_adjust=False, progress=False, threads=False, multi_level_index=False)
        raw.index = raw.index.tz_convert("UTC")
        compared = mismatched = session_errors = missing = 0
        for bar in served:
            stamp = datetime.fromtimestamp(bar["time"], timezone.utc)
            if stamp >= now - SETTLE:
                continue
            if expected_session(stamp) != bar["session"]:
                session_errors += 1
            if stamp not in raw.index:
                missing += 1
                continue
            row = raw.loc[stamp]
            compared += 1
            same = (bar["open"], bar["high"], bar["low"], bar["close"], bar["volume"]) == (
                float(row["Open"]), float(row["High"]), float(row["Low"]), float(row["Close"]), int(row["Volume"]))
            mismatched += not same
        ok = compared > 0 and not (mismatched or session_errors)
        failures += not ok
        print(f"{interval:>3}: {'PASS' if ok else 'FAIL'} compared={compared} ohlcv_mismatches={mismatched} "
              f"session_errors={session_errors} absent_from_direct_download={missing}")
    print("ALL PASSED" if not failures else f"{failures} FAILED")
    return 1 if failures else 0


if __name__ == "__main__":
    raise SystemExit(main())
