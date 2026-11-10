---
id: F-015
found: 2026-11-10
area: backtest
tags: [finding]
---

# F-015: NumPy slices expose the full array through base

Index: [[Findings]]

> **In plain words:** The first version of the backtester had a hidden back door to future prices. It was found and closed before anything used it.

**What:** A NumPy slice such as `close[:i+1]` is a view, and `view.base` is the entire original array, future bars included.

**Why it matters:** The first engine design handed strategies such slices, so a strategy could read the future with one attribute. Strategies now receive copies only (`SeriesView`).

**Evidence:** Found while designing the negative-control test, 2026-11-10; regression test `test_nothing_handed_to_a_strategy_points_at_the_full_arrays`.

**Related:** [[D-033 Look-ahead guard - copies, truncation and mirroring]]
