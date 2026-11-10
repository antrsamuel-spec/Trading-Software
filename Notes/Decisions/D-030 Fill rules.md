---
id: D-030
date: 2026-11-10
status: active
tags: [decision]
---

# D-030: Fill rules

Index: [[DECISIONS]] · Decided 2026-11-10

> **In plain words:** The pretend trades are filled cautiously: a little worse than the chart would suggest, never better, so results aren't flattering.

**Decision:** Decisions are made after a bar closes; orders are tried on the next bar only. Market orders fill at the next open plus or minus slippage. Limits fill only when price trades through. Stops trigger on touch and slip. Stops are checked before limits within a bar. A stop created inside a bar is checked against the rest of it. All order levels and protective stops sit on the tick grid, rounded the pessimistic way.

**Why:** The brief requires next-bar execution and through-the-limit fills. Where a 5-minute bar can't reveal what happened first, the worse outcome is assumed so results aren't flattered.

**Notes:** Details and examples: [[Fill Rules]]. Off-grid prices were a real bug ([[F-020 Stops at entry plus or minus ATR produced impossible prices|F-020]]).
