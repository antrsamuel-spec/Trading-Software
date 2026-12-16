---
id: D-125
date: 2026-12-16
status: active
tags: [decision, terminal, data]
---

# D-125: Coin pages and comparisons

Index: [[DECISIONS]] · Plain English: [[PE-56 Know the coin and compare it]] · Phase: [[Phase 39 - Coin Pages]] · Legal: [[LG-42 CoinLore - legal check|LG-42]] · Previous: [[D-124 Market monitor and fluid charts|D-124]]

> **In plain words:** the terminal now tells you how big a coin really is, how it did over a year, and how closely coins move together.

**Extended instead of added (D-124):** DES got performance, supply and the sources of the index price; FUND the premium and the payment limit; OI the largest accounts and who was in a hurry. Only **COMP** and **CORR** are new.

**Supply needs a second source.** Binance knows contracts, not coins. Read on 2026-12-16:

| Source | Free terms | Chosen |
|---|---|---|
| CoinLore | Free for websites, browser calls allowed, visible link asked for | Yes |
| CoinPaprika | Free access for personal use only | No |
| CoinGecko | Scope depends on a chosen plan; calls from a browser discouraged | No |

**A coin must match by ticker and by price (3 %).** Tickers are not unique: "JUP" led to a coin at a thousandth of the price. A wrong match would show a believable but wrong market value, so without a match nothing is shown. The market value uses Binance's live price and CoinLore's supply.

**Comparisons:**
- All lines start at zero on the same candle; a coin listed later shortens the period for all.
- Correlation, beta and volatility use logarithmic changes of finished candles; the forming candle counts only for "change".
- Yearly volatility uses 365 days, because crypto trades every day.
- Six coins at most, with fixed colours checked by script for colour-blind readers on dark and light.

**Not done:** supply over time, token unlock dates and holders (no free source with fitting terms); funding and open interest of other exchanges (they need more hosts and licence checks).
