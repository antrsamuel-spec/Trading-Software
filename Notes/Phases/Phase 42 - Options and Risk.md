---
tags: [phase]
phase: 42
---

# Phase 42 - Options and Risk

Up: [[Index]] · Decision: [[D-127 Options and stress tests in the browser|D-127]] · Session: [[2026-12-16 S44 Options and risk]] · Plain English: [[PE-58 Options and what could go wrong]]

> **In plain words:** live options, an option calculator, a volatility surface, and stress tests of your own positions.

Branch `phase-42-options-risk`, built on `main`. Phase 41 (stocks) was dropped.

## What changed
- **OMON:** all expiries with the move options expect; one expiry with calls and puts, live bid, ask, fair price, volatility, delta.
- **OVME:** eleven ready-made structures or typed legs (`29JAN27 +45000C -50000C`), Greeks, largest gain and loss, break-even, chart, "what if".
- **OVDV:** volatility as a surface to turn, by strike, by expiry.
- **GV:** past volatility against what options expected, for every coin.
- **RISK:** shocks of price and volatility, twelve past episodes, the last 365 days (value at risk, expected shortfall).
- **Code:** `frontend/src/options/` (maths, feed, legs, history, risk), `XYChart`, `SurfaceChart`, screens in `terminal/`.
- **Academy:** lessons "Options in the terminal" (2.12) and "Stress tests for your positions" (4.11).
- **Legal:** privacy policy 2.11, data sources, storage page, security policy (Deribit's live stream). The first-visit notice does not appear again, because Deribit was already named.

## Verification
- **Against Deribit, all options at one moment (3,892 of seven coins):** fair prices differ by 0.002 % (BTC, ETH) and 0.001 % (others) of the coin's price in the middle case, at most 0.07 %. That test covers BTC and the coins paid in USDC. Delta, vega and theta of three options agree with the exchange's own.
- **Unit tests:** 808 Python and 271 frontend tests passed (34 new)
- **Pyodide:** 807 passed, 1 skipped
- **Full `ui_check.mjs`:** third run 420 of 420 passed, no browser errors. Run 1: 418 passed, 2 failed (two checks that count bright pixels on live charts; they passed unchanged in runs 2 and 3, so probably live data, cause not proven). Run 2: 418 passed, 2 failed (a real older error, F-083, fixed; and a check that read the economy table before the exchange rates had arrived, corrected). US figures were not checked: the 25 daily questions of the US statistics bureau were used up.
- **Looked at:** screenshots in the dark and the light theme, enlarged and small. This found the error in [[F-082 Chance of a gain missed the falling side|F-082]], a missing line in GV and the surface hiding its highest part; all fixed.

## Limits
- All stress results are estimates. **Margin, liquidation, funding and fees are left out.**
- Before March 2021 nothing is known about expected volatility; it is left unchanged there. Coins other than ETH use Bitcoin's change of volatility.
- Far strikes have few offers; the fair price may not be one you could trade at.
- A position in an option that has ended shows "ended" and is not counted.
- Nobody with a finance background has checked the maths yet.
- Tested with Chrome on Windows only.
