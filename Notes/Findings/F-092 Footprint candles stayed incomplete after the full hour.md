---
id: F-092
found: 2026-12-20
area: orderflow
tags: [finding]
---

# F-092: Footprint candles stayed incomplete after the full hour

Index: [[Findings]] · Phase: [[Phase 51 - Your Own Data History]] · Related: [[F-089 A live footprint candle once lacked a tenth of its volume|F-089]]

> **In plain words:** shortly after every full hour, the engine could say "not finished yet" about footprint candles that were finished. The numbers in them were right.

**What:** a 30-minute window that begins in the middle of the hour before loads only part of that hour. The engine then believed it knew all trades only up to the full hour, so each candle of the new hour counted as incomplete, and the data's age was too high.

**Found by:** the full browser check at 20:14, after it had been changed to wait for the mark "complete". At 20:25 and 20:40 the same check was fine, because the window no longer reached into the hour before.

**Fix / consequence:** an hour that was loaded after its end no longer holds back the next one (`orderflow/trades.py`). Backtests use daily files and were not affected.

**Evidence:** `test_candles_after_the_full_hour_count_as_complete` failed before the fix and passes after it.
