---
id: F-006
found: 2026-11-09
area: data
tags: [finding]
---

# F-006: Yahoo rolled ES=F and NQ=F on 2026-09-14

Index: [[Findings]]

> **In plain words:** Yahoo's default ES series jumps 67.5 points on 14 Sept 2026 just from switching contracts.

**What:** ES=F matches ESZ26 exactly from the 15:00 UTC bar on Monday 2026-09-14 (09:00 CT). The bar before differs by 67.5 points. NQ=F switched at the same bar with a 294-point jump. That is 17 hours after CME's roll moment (Sunday 17:00 CT).

**Why it matters:** The default chart and any backtest on ES=F contain a fake 67.5-point move. It is now marked on the chart.

**Evidence:** `scripts/find_yahoo_rolls.py`, 2026-11-09.

**Related:** [[D-023 Yahoo's own rolls are recorded and marked]]
