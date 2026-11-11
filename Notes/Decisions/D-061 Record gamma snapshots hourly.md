---
id: D-061
date: 2026-11-11
status: active
tags: [decision]
---

# D-061: Record gamma snapshots hourly

Index: [[DECISIONS]] · Decided 2026-11-11 · Follows [[D-060 Gamma levels are not backtested|D-060]]

> **In plain words:** The app now saves Deribit's options data once an hour, so in a few months there will be enough history to test the gamma levels honestly.

**Decision:** `options/recorder.py` saves the full BTC and ETH chain (strike, type, expiry, open interest, mark IV, underlying price, Deribit's timestamp) to `<cache>/gamma_snapshots/currency=X/date=YYYY-MM-DD/HH.parquet`, one file per UTC hour, never rewritten, written via a temporary file. It runs as a background thread in the real app (not in tests); `TRADING_RECORD_GAMMA=0` turns it off. `scripts/record_gamma.py` records once, for Windows Task Scheduler while the app is closed.

**Why:** Owner approved (2026-11-11). History cannot be bought for free; recording it is the only honest route. Storage measured at ~44 KB per hour for both currencies (~390 MB per year).

**Limits:** Hours when neither the app nor a scheduled task runs are simply missing; a future backtest must skip them, never fill them in.
