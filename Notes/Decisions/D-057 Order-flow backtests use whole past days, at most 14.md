---
id: D-057
date: 2026-11-10
status: active
tags: [decision, phase-5]
---

# D-057: Order-flow backtests use whole past days, at most 14

Index: [[DECISIONS]] · Decided 2026-11-10 · Phase: [[Phase 5 - Order-flow Strategies]]

> **In plain words:** Order-flow tests use complete past days from Binance's exact files, up to two weeks.

**Decision:** The window is the N most recent COMPLETE UTC days (yesterday backwards), N = 1 to 14, default 3. Only exact, complete bars are used; today is left out because its file appears tomorrow. Days are loaded and turned into bars one at a time to keep memory low. A pinned re-run uses exactly the same days.

**Why:** Exact data only, so results are repeatable. Each BTC day is ~20 MB compressed (~1 minute to download the first time).
