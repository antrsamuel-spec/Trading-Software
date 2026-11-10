---
id: F-012
found: 2026-11-09
area: ui
tags: [finding]
---

# F-012: Shifting timestamps for time zones breaks charts

Index: [[Findings]]

> **In plain words:** Shifting times for display would create duplicate times when clocks go back in autumn.

**What:** Shifting chart timestamps to show local time creates duplicate times in the hour repeated when daylight saving ends, and the chart requires strictly increasing times.

**Why it matters:** Keep data in UTC and convert only in the label formatters.

**Evidence:** Known Lightweight Charts behaviour; design decision before coding.

**Related:** [[D-012 Display time zones use formatters, not shifted timestamps]]
