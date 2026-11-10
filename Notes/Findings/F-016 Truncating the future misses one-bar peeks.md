---
id: F-016
found: 2026-11-10
area: backtest
tags: [finding]
---

# F-016: Truncating the future misses one-bar peeks

Index: [[Findings]]

> **In plain words:** The first anti-cheating check had a blind spot. It now also flips the future upside down, which a cheater can't hide from.

**What:** Rerunning a strategy with future bars removed only changes what a one-bar-ahead peek sees at the very last bar, and the strategy may not have been about to act there, so the check can pass despite a leak.

**Why it matters:** The first look-ahead check missed a simulated engine leak. Mirroring the future (every rise becomes a fall) forces a different decision at the cut.

**Evidence:** Failing negative-control test, 2026-11-10; now guarded by a test at a cut that truncation provably can't see.

**Related:** [[D-033 Look-ahead guard - copies, truncation and mirroring]]
