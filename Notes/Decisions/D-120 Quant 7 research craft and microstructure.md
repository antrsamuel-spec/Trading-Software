---
id: D-120
date: 2026-12-11
status: active
tags: [decision, academy]
---

# D-120: Quant 7, research craft and microstructure

Index: [[DECISIONS]] · Plain English: [[PE-51 Turning knowledge into a research practice]] · Phase: [[Phase 34 - Quant Research Craft]] · Previous: [[D-119 Quant 6 machine learning|D-119]]

> **In plain words:** the last part of the quant track covers what trading really costs, how big a strategy can get, which data traps make backtests lie, and how to take a strategy live and know when to stop.

**Owner request (2026-12-11):** "go ahead with quant 7".

**Decisions:**
- Track `q7` "Research craft and microstructure", 10 lessons (Q7.1-Q7.10) in the deeper format: spreads (effective, realised, Roll), price impact (Kyle's lambda, square-root law), order-flow statistics (tick rule, bulk volume, long memory), optimal execution (TWAP, VWAP, Almgren–Chriss), market making (Glosten–Milgrom, Avellaneda–Stoikov), backtest realism, research design and the research log, data pitfalls, capacity and alpha decay, going live with monitoring and a stopping rule.
- The lessons build on the existing order-flow and process lessons (aggressor, book engine, delta, costs, orders, process, going live) instead of repeating them.
- Statements about the app were checked in code: the engine's fill rules (`backtest/engine.py`), the Signal lab's required t (`research/signal.py`), `known_at` alignment strictly before the bar close and the Binance 5-minute shift (`altdata/`, F-050), the slippage setting in ticks (`backtest/config.py`).
- 6 new drills (`roll-spread`, `sqrt-impact`, `kyle-impact`, `gm-spread`, `reservation-price`, `min-sharpe`); final test `exams/q7.exam`: 18 questions + 8 drills.
- This completes the 7-part quant track (D-110).

**Not claimed:** that the content was reviewed by a qualified quant (Needs Owner). The square-root law and published decay figures are presented as empirical rules with wide error bars.
