---
id: F-086
found: 2026-12-17
area: orderflow
tags: [finding]
---

# F-086: A half-loaded footprint candle looked complete

Index: [[Findings]] · Phase: [[Phase 45 - One Design]]

> **In plain words:** a footprint candle could show only part of its trades without saying so. Such candles now stay plain until everything is there.

**What:** two ways. A candle opened by the live stream, whose earlier trades were still loading, was drawn as if whole. And an hour stored from its middle on counted as complete when a longer window was asked for, so its first candle had too little volume and the missing part was never loaded.

**Found by:** reviewing the code for the live footprint, then a test.

**Fix / consequence:** the engine reports the exact gaps (`gaps` in `orderflow/trades.py`) and leaves out every candle that touches one; the page does the same for streamed candles. The missing part is loaded in the background. Backtests were not affected: they use whole past days.

**Evidence:** tests `test_a_candle_whose_older_trades_are_missing_stays_out` and "a bar whose older trades are still loading"; the browser check compares a finished candle with Binance's own.
