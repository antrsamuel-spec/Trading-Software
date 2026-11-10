---
tags: [phase]
phase: 3
status: complete-awaiting-review
---

# Phase 3: Footprint (order flow)

Up: [[Index]] · Evidence: [[2026-11-10 S4 Verification]] · Plain version: [[PE-14 Order flow and footprints]]

> **In plain words:** The footprint shows, inside each price bar, how much was bought by aggressive buyers and sold by aggressive sellers at every price step. It's built from every individual trade, for Bitcoin and Ethereum, whose trade history is free.

## Requirements from the brief

| Requirement | Result | How it was checked |
|---|---|---|
| Trade-data adapter interface | Done: `TradeAdapter` in `orderflow/trades.py` | Unit tests with stand-in sources |
| Only used if a source is configured; else "trade data not configured" | Done: CME symbols return that message | Unit test, API test, browser check |
| Per bar: bid volume, ask volume, delta per price level, POC, cumulative delta | Done: [[D-044 Footprint definitions\|D-044]] | Hand-calculated tests |
| Verification script comparing footprint totals with bar volume | Done: `scripts/verify_footprint.py` | Real data, below |

## Real-data verification

Footprints were compared with Binance's own 5-minute bars on a full day (2026-11-08):

| Coin | Trades | Bars | Bars matching exactly |
|---|---|---|---|
| BTC | 1,811,143 | 288 | 288 |
| ETH | 2,915,042 | 288 | 288 |

The comparison covered total volume, aggressive-buy volume, trade count, open, high, low and close, with no rounding tolerance. Live windows differ slightly at bar edges and are labelled approximate ([[F-025 Merged trades don't match bars - per-fill files do|F-025]]).

## Also added for crypto

- BTC and ETH charts and backtests from Binance ([[D-039 Crypto order flow from Binance's free data|D-039]]).
- 24/7 sessions ([[D-040 24-7 session model|D-040]]), decimal volume ([[D-041 Volume stored as a decimal|D-041]]), percentage fees ([[D-042 Percentage commission for crypto|D-042]]).

## Not verified

- CME footprints: no trade data source (by design).
- Binance's fee for your account tier: 0.05% is a placeholder.
- Behaviour when Binance is blocked in a country (HTTP 451): there is a message for it, but it was never seen live.

## Limits

- Live footprints cover at most the last 30 minutes ([[F-024 Binance's live trade feed is slow|F-024]]).
- At most 96 bars are drawn at once.
- Order flow on crypto is not the same market as ES order flow.
