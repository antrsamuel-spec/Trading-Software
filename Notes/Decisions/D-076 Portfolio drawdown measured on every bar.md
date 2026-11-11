---
id: D-076
date: 2026-11-11
status: active
tags: [decision, audit]
---

# D-076: Portfolio drawdown measured on every bar

Index: [[DECISIONS]] · Decided 2026-11-11 · Audit: [[2026-11-11 Full Project Audit]]

> **In plain words:** A portfolio's worst losing stretch now counts dips inside a day, not just end-of-day values.

**Decision:** Legs are combined on the union of all their bar times (carried forward between a leg's bars) for drawdowns (code label A-03); daily values remain for returns, Sharpe and correlation. The drawdown chart shows each day's worst point. A one-leg portfolio now has exactly the backtest's drawdown (checked by a test and by the system check on real data).

**Why:** Daily closes hid most of the drawdown: $1,300 shown versus $4,103 real for the ES + BTC check portfolio (F-044).
