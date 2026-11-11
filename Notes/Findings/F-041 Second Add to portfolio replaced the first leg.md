---
id: F-041
found: 2026-11-11
area: ui
tags: [finding]
---

# F-041: Second "Add to portfolio" replaced the first leg

Index: [[Findings]]

> **In plain words:** Adding a second strategy to a portfolio from the Backtest tab threw away the first one.

**What:** The Portfolio tab removes its empty starting leg when the first setup arrives. It recognised that leg by its contents (one unlabelled moving-average leg), which a real ES leg also matched.

**Fix / consequence:** The tab now remembers explicitly whether the starting leg is still untouched; any edit, added leg, load or hand-over clears that. Found by the browser check (1 leg instead of 2); now passes.

**Evidence:** ui_check.mjs, 2026-11-11.
