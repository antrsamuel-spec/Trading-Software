---
id: D-052
date: 2026-11-10
status: active
tags: [decision, phase-4]
---

# D-052: Gamma levels from Deribit's free options data, crypto only

Index: [[DECISIONS]] · Decided 2026-11-10 · Phase: [[Phase 4 - Charts, Risk and Gamma]]

> **In plain words:** Options gamma levels are estimated for Bitcoin and Ethereum from Deribit's free data; ES shows 'not configured'.

**Decision:** Phase 4 uses Deribit's public API (no account): instrument list plus book summary, two requests per snapshot, cached one minute. CME options open interest is not free, so ES returns 'Options data not configured'.

**Why:** Same reasoning as Phase 3: no money for paid data; Deribit carries most crypto options open interest.
