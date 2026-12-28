---
id: D-165
date: 2026-12-28
status: active
tags: [decision, orderflow, ui]
---

# D-165: Missing trades are shown as missing

Index: [[DECISIONS]] · OBRIUM item 3

> **In plain words:** where the app has no trades for a stretch of time, the chart now shows a hole: hatched candles and a broken line. A running total says from what time it counts.

## What was wrong
- The cumulative delta said "since midnight UTC" but added up only from the first trade loaded.
- Its line was drawn straight across hours that had not loaded, which looked like data.

## Now
- The engine records for every bar from when its total counts (`cumulative_from`): the latest of midnight UTC, the start of the loaded window, and the last hole. It starts again after a hole.
- The delta line breaks at holes. The readout adds "since 10:15, not midnight UTC".
- Candles of the loaded window without trades are hatched.
- Older hours: a progress bar and **Stop** (`DELETE /api/footprint/history`); **Load them** resumes.
- Already so before: newest hour first, each hour downloaded once.

## Checked
`scripts/verify_footprint.py`: the 12 candles of 25 December 13:00–14:00 UTC match Binance exactly in volume, buy volume, trade count and prices.

## Not done
- **Bulk history files** are not used for the live window: Binance publishes a day's file one or two days later.
- The newest candles come from the live feed, which merges fills; they are approximate, and were before.
- History from a recorder is Phase 2 (item 6).
