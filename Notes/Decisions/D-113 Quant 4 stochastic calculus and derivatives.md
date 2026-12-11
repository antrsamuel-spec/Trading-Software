---
id: D-113
date: 2026-12-10
status: active
tags: [decision, academy]
---

# D-113: Quant 4, stochastic calculus and derivatives

Index: [[DECISIONS]] · Plain English: [[PE-44 How options and futures are priced]] · Phase: [[Phase 27 - Quant Derivatives]] · Builds on: [[D-112 Quant 3 time series|D-112]]

> **In plain words:** part 4 of the quant track teaches how options, futures and perpetuals are priced, and what their prices and risks mean.

**Owner request (2026-12-10):** "continue with quant 4 please".

**Decisions:**
- Track `q4` "Stochastic calculus and derivatives", 10 lessons (Q4.1-Q4.10): Brownian motion and quadratic variation, Itô's lemma and GBM (mean against median, Euler scheme), payoffs and put-call parity, binomial trees with American exercise, Black-Scholes with a Monte Carlo check, the Greeks (checked by finite differences) and dealer gamma, discrete delta hedging and realised against implied volatility, implied volatility and the smile, Monte Carlo pricing with control variates, futures basis and perpetual funding.
- Exercises again use only numpy and the standard library (`statistics.NormalDist`; vectorised with `np.vectorize` where arrays are needed).
- Lessons link to the app's own gamma and positioning lessons, and the Monte Carlo lesson states the backtester's rule for stops inside a bar (checked in `backtest/engine.py` and `report.py`: the stop is assumed hit first).
- Six new drills (`gbm-median`, `put-call-parity`, `risk-neutral`, `atm-option`, `delta-hedge`, `funding-annual`); final test `exams/q4.exam`: 18 questions plus 8 drills.

**Not claimed:** that the content was reviewed by a qualified quant (Needs Owner). Nothing here is advice to trade options or carry trades.
