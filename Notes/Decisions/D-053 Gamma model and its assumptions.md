---
id: D-053
date: 2026-11-10
status: active
tags: [decision, phase-4]
---

# D-053: Gamma model and its assumptions

Index: [[DECISIONS]] · Decided 2026-11-10 · Phase: [[Phase 4 - Charts, Risk and Gamma]]

> **In plain words:** How the gamma numbers are calculated, and the guess they depend on.

**Decision:** Black-Scholes gamma with Deribit's mark implied volatility, rate 0, 365-day year. GEX = gamma x open interest x contract size x price^2 x 1%. Calls count +, puts - (assumes dealers are long calls, short puts). Zero gamma: where total GEX changes sign across +/-20% of the price, IVs fixed. Walls: largest call and put GEX strike. Default: expiries within 90 days. Every output is labelled ESTIMATE and the assumptions are returned with every response.

**Why:** The common public method; dealer positioning is not observable, so the sign is an assumption and is stated as one.

**Update 2026-12-25:** only Deribit's options are counted. That is about half of the open Bitcoin options today ([[F-105 Deribit has only about half of the Bitcoin options|F-105]]).
