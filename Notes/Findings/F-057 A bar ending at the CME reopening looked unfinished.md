---
id: F-057
found: 2026-11-15
area: timeframes
tags: [finding]
---

# F-057: A bar ending at the CME reopening looked unfinished

Index: [[Findings]] · Session: [[2026-11-15 S13 Timeframes and 24-hour footprints]]

> **In plain words:** A 4-hour bar ending at 17:00 Chicago would have stayed 'still forming' all weekend.

**What:** At exactly 17:00 CME reopens, so 'the last moment the market was open before 17:00' returned 17:00 itself instead of the 16:00 close. Caught by a new test before release.

**Fix / consequence:** The check now looks just before the bar's end.

**Evidence:** 2026-11-15 S13 Timeframes and 24-hour footprints.
