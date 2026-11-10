---
id: D-044
date: 2026-11-10
status: active
tags: [decision]
---

# D-044: Footprint definitions

Index: [[DECISIONS]] · Decided 2026-11-10

> **In plain words:** The footprint sorts every trade into price steps inside each bar and counts who was the aggressive side, using exact whole-number arithmetic.

**Decision:** Price rows are fixed steps of the row size (BTC $10, ETH $1 by default, a multiple of the tick) labelled by their lower edge. Ask volume = aggressive buyers, bid volume = aggressive sellers, unknown counted separately, delta = ask - bid. POC = row with most volume; ties go to the row nearest the bar's midpoint, then the lower price. Cumulative delta restarts each trading day. All sums use whole units (quantity steps and ticks), so they are exact.

**Why:** Matches the Phase 3 design note, plus deterministic tie-breaking and exact arithmetic so the verification can demand zero differences.

**Notes:** The newest bar is marked 'forming' until all its trades are in.
