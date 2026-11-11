---
tags: [phase]
phase: 4
---

# Phase 4 - Charts, Risk and Gamma

Up: [[Index]] · Session: [[2026-11-10 S5 Phase 4 build]] · Verification: [[2026-11-10 S5 Verification]]

> **In plain words:** footprint charts, risk tools in the backtester, and estimated options gamma levels for Bitcoin and Ethereum.

## What works (verified)
- Footprint candles in the Chart tab for BTC/ETH, past day (exact) and live 5-30 min (approximate)
- Risk layer: stops (points/ATR/%/strategy), R-multiple or points targets, risk-% sizing, time exit, daily loss limit; in backtest, sweep and walk-forward
- Standard fees pre-filled, editable, resettable; numbered steps; backtest -> optimizer hand-over
- Gamma estimates for BTC/ETH: total GEX, zero gamma, call/put walls, by-strike plot, dashed lines on the chart, freshness badge, ESTIMATE label and assumptions

## What doesn't / limits
- No gamma for ES/NQ/YM/RTY: CME options open interest is not free
- Dealer positioning is assumed, not known ([[D-053 Gamma model and its assumptions|D-053]])
- Gamma lines use Deribit's prices; Binance's perpetual can differ from Deribit's index by a few dollars
- Stops/targets fill on the next bar's range under the existing fill rules; intrabar order of high and low is unknown, so stops are assumed first ([[Fill Rules]])
