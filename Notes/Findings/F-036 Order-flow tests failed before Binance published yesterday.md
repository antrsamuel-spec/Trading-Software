---
id: F-036
found: 2026-11-11
area: orderflow
tags: [finding]
---

# F-036: Order-flow tests failed before Binance published yesterday

Index: [[Findings]]

> **In plain words:** Early in the (UTC) morning, yesterday's trade file isn't out yet, and order-flow backtests failed instead of using the day before.

**What:** At 05:50 UTC on 2026-11-11 the 2026-11-10 file was not published. The loader fell back to the slow live feed for a whole day and hit the 30-minute limit (HTTP 422). Found by the browser check.

**Fix / consequence:** A cheap check (the tiny checksum file, or a complete exact cache) decides whether a day is available. The default window moves back one day with a warning; a pinned window that includes an unpublished day is refused with a clear message. Test added; browser check passes (window 2026-11-08 to 09).

**Evidence:** ui_check.mjs run, 2026-11-11; tests/test_orderflow_strategies.py.
