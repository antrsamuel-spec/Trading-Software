---
tags: [phase]
phase: 39
---

# Phase 39 - Coin Pages

Up: [[Index]] · Decision: [[D-125 Coin pages and comparisons|D-125]] · Session: [[2026-12-16 S42 Coin pages]] · Plain English: [[PE-56 Know the coin and compare it]]

> **In plain words:** supply and market value, a year of performance, deeper funding and positions, and fair comparisons between coins.

Branch `phase-39-coin-pages`, built on `main`.

## What changed
- **DES:** performance over 7, 30, 90 and 365 days, year high and low, volatility, market value, supply, and the exchanges behind the index price.
- **FUND:** premium hour by hour, largest allowed payment. **OI:** largest accounts' positions, share of hurried buying.
- **COMP** (up to six coins from one start, live) and **CORR** (every pair of a watchlist).
- **Academy:** new lesson "Know the coin, and compare it"; the functions lesson updated.
- **Legal:** CoinLore added to the notice, privacy policy (2.9), data sources and security policy. Terms version 2.2, so the notice appears once more ([[LG-42 CoinLore - legal check|LG-42]]).
- **Fixed on the way:** month labels on charts ([[F-080 Month labels were one month off in American time zones|F-080]]).

## Verification
- **Unit tests:** 805 Python and 222 frontend tests passed
- **Pyodide:** 804 passed, 1 skipped
- **Full `ui_check.mjs`:** 365 of 365 checks passed (2026-12-16)
- **Second source:** Bitcoin's 30-day and 1-year changes (-31.7 %, -48.4 %) agree with CoinLore's own (-31.3 %, -48.2 %).
- **Looked at:** screenshots in the dark and the light theme, enlarged and in a small panel.

## Limits
- Coverage of supply: of 520 markets, 368 matched within CoinLore's 1,000 largest coins alone. The app searches the whole list, so it finds more, but the full number was not counted. New coins often have none.
- CoinLore's supply figures were not checked against the projects themselves, apart from Bitcoin's maximum of 21 million.
- Tested with Chrome on Windows only.
