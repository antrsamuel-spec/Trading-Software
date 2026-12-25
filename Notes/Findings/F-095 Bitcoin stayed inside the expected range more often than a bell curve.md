---
id: F-095
found: 2026-12-25
area: research
tags: [finding]
---

# F-095: Bitcoin stayed inside the expected range more often than a bell curve

Index: [[Findings]] · Phase: [[Phase 58 - Options Desk and World]] · Lesson: [[AC E1.7 The expected range on your chart]]

> **In plain words:** options expected larger days than most of those that came.

**What:** 1,000 days to 24 December 2026. The range is the volatility index (DVOL) known before the day began, divided by the square root of 365.

| | Bitcoin | Ether | A bell curve would give |
|---|---|---|---|
| Closed inside one usual move | 77.9 % | 76.7 % | 68.3 % |
| Closed inside two | 94.8 % | 94.3 % | 95.4 % |
| Never left one, also not in between | 52.6 % | 50.2 % | - |
| Average usual move | 2.54 % | 3.41 % | - |

- Two reasons fit together: options cost more than the movement that followed, on average, and prices have many quiet days and a few very large ones.
- Outside two usual moves there are more days than the bell curve allows. The large days are the ones that count.

**Consequence:** the indicator counts on the candles that are loaded and shows the result at the top of the chart.

**Evidence:** `scripts/lesson_numbers.py` `range`.
