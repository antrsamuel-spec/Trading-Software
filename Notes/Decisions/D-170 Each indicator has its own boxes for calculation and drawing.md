---
id: D-170
date: 2026-12-28
status: active
tags: [decision, ui, chart, indicators]
---

# D-170: Each indicator has its own boxes for calculation and drawing

Index: [[DECISIONS]] · Plan: `docs/CUSTOMIZATION.md` (stage C2)

> **In plain words:** every indicator now has a small gear. It opens boxes for how it is worked out and how it looks.

## Decided
- The numbers that sat in the menu's rows moved into the boxes; the row shows the indicator's name with its settings.
- Gear in the menu, or a right click in the indicator's own pane.
- Boxes: Calculation, Shape and place, one per line, Histogram, Levels.
- New ways of calculating: price used (close, open, high, low, middles); Bollinger average simple, exponential or weighted; ATR smoothing; RSI and stochastic levels; an average over volume; VWAP from each day, week or month, with bands.
- Saved charts from before load unchanged; only what differs from the default is stored.
- Display only: the strategy builder and backtests keep their own calculation.
