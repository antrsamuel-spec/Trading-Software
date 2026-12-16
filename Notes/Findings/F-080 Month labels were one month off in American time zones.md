---
id: F-080
found: 2026-12-16
area: chart
tags: [finding]
---

# F-080: Month labels were one month off in American time zones

Index: [[Findings]] · Phase: [[Phase 39 - Coin Pages]]

> **In plain words:** on charts over several months, the mark for 1 December said "Nov" if your clock was set to Chicago or New York. It now says "Dec".

**What:** the chart library marks a new month at midnight UTC. In Chicago that is still the evening before, so the label named the old month. The same happened with years. All charts were affected; prices and the times at the crosshair were right.

**Fix / consequence:** labels for months and years are named in UTC (`formatTick`). Days and hours stay in the chosen time zone.

**Evidence:** screenshot of COMP over one year; test in `logic.test.ts`.
