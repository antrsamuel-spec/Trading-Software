---
id: F-074
date: 2026-12-03
tags: [finding]
---

# F-074: Live chart checks fail on main too

Session: [[2026-12-03 S22 Order flow course]]

> **In plain words:** four browser checks on live charts fail, with and without this phase. The cause is not known yet.

- Both versions, 4 failures each in their last run (2026-12-03, BTC moving fast): heatmap hover readout; returning from the live heatmap to candles; two charts side by side; one timeframe staying at "Going live…" (which one varies).
- One earlier run of this phase also showed a Python error in the engine's background footprint loading. It did not return in the next full run.
- Open: whether these are app faults or slow loading. Needs its own look.
