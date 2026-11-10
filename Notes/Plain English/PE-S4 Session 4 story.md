---
tags: [plain-english, story]
date: 2026-11-10
---

# Session 4 story: footprints on Bitcoin and Ethereum

Up: [[Plain English Index]] · Technical version: [[2026-11-10 S4 Phase 3 build]]

**Goal (your words):** go with crypto for now, since you can't pay for futures trade data; both Bitcoin and Ethereum.

## What happened

1. **Checking what's free.** Binance offers every trade as daily files plus a live feed, with no account. Each day's file is checked against a published fingerprint before use.
2. **Teaching the program about crypto.** It trades 24/7, never expires, is traded in fractions of a coin, and pays fees as a percentage. Each of these needed a change; ignoring any one would have made results quietly wrong.
3. **The live feed was too slow.** The first design downloaded whole hours live. One busy Bitcoin hour took almost 4 minutes, so the program stalled. Now past days come from fast daily files, and live is limited to the last 30 minutes.
4. **The first trade file didn't quite match.** Footprints from Binance's "grouped trades" file disagreed with Binance's own price bars on a few dozen bars a day. The differences cancelled out between neighbouring bars, which revealed the cause: grouped trades near the edge of a bar were being filed in the next one. Switching to the file that lists every single trade made **all 288 bars match exactly**, for both coins.
5. **Other bugs caught along the way:**
   - Two identical results got different ID codes, because one stored a number as "5" and the other as "5.0".
   - An automatic check misread Bitcoin's price because of the letter C in "BTC".
   - One rule (upgrading blurred live data to the exact file later) wasn't really tested; a test was added.
6. **The new Footprint tab**, plus Bitcoin and Ethereum on the Chart and Backtest tabs.

## Proof

- 272 Python tests, 14 web-page tests and 42 robot-browser checks pass.
- All 16 deliberate breaks are caught.
- On a full real day, every footprint bar matches Binance's own figures exactly.

**Outcome:** Phase 3 complete, waiting for your review on GitHub.
