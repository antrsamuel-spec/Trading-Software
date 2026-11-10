---
id: F-035
found: 2026-11-10
area: backtest
tags: [finding]
---

# F-035: The commission warning still said placeholder

Index: [[Findings]]

> **In plain words:** After the commission became a deliberate estimate, the warning still called it a placeholder, and showed it for crypto too.

**What:** The warning text predated D-055 and did not check the commission model.

**Fix / consequence:** It now says it is a deliberately high estimate, and only for per-contract (CME) symbols.

**Evidence:** Code review, 2026-11-10; browser check updated.
