---
id: D-162
date: 2026-12-28
status: active
tags: [decision, testing, privacy]
---

# D-162: Figures are checked against the exchange, and errors are logged here

Index: [[DECISIONS]] · OBRIUM item 30 · Related: [[D-161 A volume profile indicator, and profiles on the side you choose|D-161]]

> **In plain words:** a script reads the numbers off the screen and asks the exchange for the same numbers. If one differs, it says so. And the app now keeps a short list of its own errors in your browser, which you can save as a file.

## The number check

`node scripts/number_check.mjs <address of the running app> <folder>` compares price, 24 h change, high, low, volume, mark price, index price, funding, open interest and (for BTC and ETH) one call and one put at the middle strike. `--coin=ETH` picks another market. `--wrong=price` makes a reference wrong on purpose; the check must then fail.

- Rounding on screen is allowed for; a moving market gets five tries.
- It needs the internet and a browser, so it is not part of the offline tests. The rules it judges by are (`tests/test_number_compare.py`).

**Not covered:** other screens, the chart's candles, the top strip, gamma figures (checked against Python by golden tests, and item 1 changes them).

## The error log

- Kept in this browser (`errors.v1`), the last 200, repeats counted. Shown, exported and emptied under Legal → Browser storage.
- Email addresses, keys, tokens, queries of web addresses and the user folder name are removed before storing.
- Noted: errors nobody caught, and data loads that failed in the terminal's screens. Errors the app handles elsewhere are not noted yet.
- **No outside error service.** It would be another company receiving data.
