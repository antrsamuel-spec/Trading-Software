---
id: D-039
date: 2026-11-10
status: active
tags: [decision]
---

# D-039: Crypto order flow from Binance's free data

Index: [[DECISIONS]] · Decided 2026-11-10

> **In plain words:** Bitcoin and Ethereum were added because their complete trade history is free, which makes it possible to study order flow without paying for data.

**Decision:** BTC and ETH are added as Binance USD-M perpetual futures (BTCUSDT, ETHUSDT). Their bars, trades and footprints use Binance's public data, with no account or key.

**Why:** The owner has no budget for paid CME trade data and chose crypto to learn order-flow methods. No free source of CME trade-by-trade data with aggressor side exists ([[F-028 No free CME trade data, but free crypto trade data|F-028]]).

**Notes:** The methods carry over to futures; the market behaviour does not automatically. Re-test anything on ES before trusting it there.
