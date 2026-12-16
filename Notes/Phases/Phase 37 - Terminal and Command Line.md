---
tags: [phase]
phase: 37
---

# Phase 37 - Terminal and Command Line

Up: [[Index]] · Decision: [[D-123 Terminal with a command line|D-123]] · Session: [[2026-12-15 S40 Terminal]] · Plain English: [[PE-54 The terminal]]

> **In plain words:** a new Terminal tab with up to four linked screens, steered by typing, and smoother live charts.

Branch `phase-37-terminal`, built on `main`.

## What changed
- **Command line** on every tab, with suggestions, earlier commands and an explanation for every function.
- **Terminal tab:** one to four panels, colour groups, back and forward, saved views.
- **Functions:**
  - markets: W watchlist, MOST ranking of all perpetuals
  - one market: DES description, HP price table with CSV, FUND funding history, OI open interest
  - charts: GP, GIP, FPC footprint, HEAT order book, MDM ladder, QR trade list
  - news and dates: N, TOP, ECO, ALRT
  - codes that open the existing tabs, and HELP
- **Live charts:** candles glide; the prices in the top bar follow every trade.
- **Header:** stays on one line on normal screens, which leaves more room for charts.
- **Academy:** two new lessons, "The terminal and its command line" and "The terminal's functions"; the lesson on live candles updated.

## Verification
- **Unit tests:** 805 Python tests and 205 frontend tests passed.
- **Full `ui_check.mjs`:** 341 of 343 checks passed in one run. The two failures: the order-book profile check counted too few green pixels (the screenshot shows the profile drawn; passed in two reruns of that section), and the browser logged a Binance connection message, 'Ping received after close' (not seen in the two reruns).
- **Gliding:** seen in Chrome as at least six different pictures in a row, each less than 50 ms after the last, while the price moved.
- **Problems the browser check and screenshots caught, now fixed:**
  - charts did not fill their panel, and stayed a thin strip when enlarged;
  - the header wrapped onto a second line;
  - the chart library's logo covered the "Volume" label.

## Limits
- Tested with Chrome on Windows. Phones and other browsers were not tested.
- Data comes from one exchange, Binance.
- Panels have no drawing tools; use the Chart tab.
- "Like a professional terminal" means the way of working. Its private messaging, its paid data and stocks are not here.
