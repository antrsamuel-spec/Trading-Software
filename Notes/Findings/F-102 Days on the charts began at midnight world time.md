---
id: F-102
found: 2026-12-25
area: charts
tags: [finding]
---

# F-102: Days on the charts began at midnight world time

Index: [[Findings]] · Phase: [[Phase 58 - Options Desk and World]] · Earlier: [[F-080 Month labels were one month off in American time zones|F-080]]

> **In plain words:** with the clock on Chicago, the name of a day stood at six in the evening of that day. Now it stands where the day begins.

**What:** the chart library counts days in world time (UTC), whatever zone is chosen at the top.

- On charts below one day, "Dec 24" stood at 18:00 Chicago time on 24 December, and midnight had no date.
- Daily candles were named a day early in American zones: the candle of 24 December said "Dec 23".

**Found by:** looking at the pictures of the time quarters indicator, whose days did not match the dates on the axis.

**Fix:** `chart/zoneTime.ts` gives the library the clock of the chosen zone for days, months and years. Changing the zone keeps the part of the chart that is in view. Daily candles stay days in world time and carry their own date in every zone.

**Evidence:** `zoneTime.test.ts` and `logic.test.ts` (also with the change to summer time); looked at in Chicago, New York and UTC on 5-minute, hourly, 4-hour and daily candles.
