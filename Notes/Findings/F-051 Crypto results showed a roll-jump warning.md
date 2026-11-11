---
id: F-051
found: 2026-11-11
area: integration
tags: [finding, phase-9]
---

# F-051: Crypto results showed a roll-jump warning

Index: [[Findings]] · Phase: [[Phase 9 - Signal Lab and Positioning Data]]

> **In plain words:** Every BTC/ETH backtest (since Phase 3) and lab result said 'roll jumps can create fake profits', though perpetuals never roll.

**What:** The warning checked only whether the data was back-adjusted.

**Fix / consequence:** Shown only for instruments that roll; test added.

**Evidence:** Phase 9 build and verification, 2026-11-11.
