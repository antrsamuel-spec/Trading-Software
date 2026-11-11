---
id: D-082
date: 2026-11-11
status: active
tags: [decision, phase-9]
---

# D-082: Positioning indicators in the builder, loading only what is needed

Index: [[DECISIONS]] · Decided 2026-11-11 · Phase: [[Phase 9 - Signal Lab and Positioning Data]]

> **In plain words:** Funding, open interest, long/short ratios and DVOL are new indicators; the app downloads only the data an indicator actually uses.

**Decision:** 17 indicators in a 'Positioning (crypto)' group (levels, changes, z-scores, top traders vs crowd, implied minus realised volatility). Each declares its source (metrics, funding or DVOL); strategies and the lab load only those. All pass the automatic causality test.

**Why:** A three-year funding study would otherwise download ~1,100 unneeded metrics files.
