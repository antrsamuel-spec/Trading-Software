---
id: F-054
found: 2026-11-11
area: reliability
tags: [finding, phase-9]
---

# F-054: Two requests writing the same file could crash on Windows

Index: [[Findings]] · Phase: [[Phase 9 - Signal Lab and Positioning Data]]

> **In plain words:** Occasionally a backtest failed with a server error because the chart's background refresh and the backtest saved the same cache file at the same moment.

**What:** Every saved file is written to a temporary file and swapped in; Windows refuses the swap while another request has the file open ('Access is denied'). Present since Phase 1 in the bar cache, and in five other places; two of them also used a fixed temporary name. Seen once in the browser check.

**Fix / consequence:** One helper (src/tradinglab/fileio.py) for all six: unique temporary names, one writer per file at a time, and a short retry of the swap. A test runs 16 threads reading and writing one file 200 times without errors.

**Evidence:** Phase 9 build and verification, 2026-11-11.
