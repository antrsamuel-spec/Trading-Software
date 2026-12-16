---
tags: [verification]
date: 2026-11-10
phase: 3
---

# 2026-11-10 S4 Verification

Up: [[Phase 3 - Footprint Design]] · Session: [[2026-11-10 S4 Phase 3 build]]

> **In plain words:** the checks of the footprint chart, which shows buying and selling inside each candle.

All runs used a separate `TRADING_HOME`.

## Results

| Check | Result |
|---|---|
| Python tests | 272 passed |
| TypeScript strict check | Clean |
| Frontend tests | 14 passed |
| Browser check | 42 of 42 |
| `verify_footprint.py` BTC 2026-11-08 (1,811,143 fills) | 288 of 288 bars identical |
| `verify_footprint.py` ETH 2026-11-08 (2,915,042 fills) | 288 of 288 bars identical |
| `verify_footprint.py` BTC live 15 minutes | Volume and prices matched; trade count differed (labelled approximate, as expected) |

## Deliberate breaks (16)

All caught:

- aggressor side flipped
- checksum not enforced
- merged file used
- live window from the hour start
- no live cap
- live data marked exact
- no upgrade to the daily file (only after strengthening its test)
- price rows rounded instead of floored
- POC tie rule broken
- cumulative delta never resets
- delta sign reversed
- float sums instead of whole units
- buy-volume comparison skipped
- crypto treated as closed
- percentage fee charged per contract
- source not checked per symbol

## Screenshots

![[2026-11-10-s4-footprint-day.png]]

![[2026-11-10-s4-footprint-live.png]]

![[2026-11-10-s4-chart-btc.png]]

## Not verified

- Binance blocked by location (HTTP 451): only its message exists.
- Your Binance fee tier.
- CME footprints: no data source, by design.
