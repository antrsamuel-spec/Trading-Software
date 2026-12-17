---
id: F-087
found: 2026-12-17
area: orderflow
tags: [finding]
---

# F-087: The footprint was empty late in the hour

Index: [[Findings]] · Phase: [[Phase 45 - One Design]]

> **In plain words:** after the half hour, the newest footprint candles took minutes to appear. Now they are there at once.

**What:** at most 30 new minutes of trades load while the page waits. An unfinished hour older than that was put off as a whole, so the newest candles, the ones that matter most, came last.

**Found by:** looking at a screenshot taken at 17:33.

**Fix / consequence:** the newest 30 minutes load at once and the rest of the hour follows in the background, in short steps.

**Evidence:** tests `test_past_the_half_hour_the_newest_candles_are_there_at_once` and `test_the_unfinished_hour_loads_in_slices_too`.
