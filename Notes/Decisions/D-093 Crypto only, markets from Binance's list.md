---
id: D-093
date: 2026-11-30
status: active
tags: [decision, data]
---

# D-093: Crypto only, markets from Binance's list

Index: [[DECISIONS]] · Decided 2026-11-30 · Plain English: [[PE-27 The app runs in your browser]]

> **In plain words:** this version shows only crypto, but every crypto perpetual Binance lists (about 520), not just Bitcoin and Ether.

**Decision:**
- The browser app offers **Binance USD-M perpetuals** only (owner: "only crypto this version"). Futures (ES, NQ, ...) needed Yahoo and Databento, which a browser cannot reach (no CORS) and whose terms allow personal use only ([[F-060 Market data licences do not allow showing the data to the public|F-060]]).
- **The market list comes from Binance** (`exchangeInfo` + `ticker/price`), cached for 6 hours in `markets.json`; offline the last copy is used. `browser.crypto_contracts()` builds one `ContractSpec` per TRADING USDT perpetual: symbol without "USDT", tick size and minimum quantity from Binance, 0.05 % taker commission, trade data and positioning data from Binance, categories from Binance's `underlyingSubType` tags (`ContractSpec.tags`, new `base_asset`).
- **BTC and ETH keep their curated specs** from `config/contracts.toml` (they alone have Deribit options for gamma levels and DVOL); a DVOL request for another coin now says so clearly.
- Footprint row size for other coins: about 0.02 % of the price on a 1-2-5 scale (`_nice_row`).
- The default market everywhere is BTC (`defaultSymbol(meta)`); the default source comes from the service ([[F-065 Tabs defaulted to ES and to a source the browser does not have|F-065]]).
- The futures code, tests and server stay in the repository; only the browser build leaves them out.

**Why:** the browser can only use sources that send CORS headers and allow personal use by the visitor: Binance and Deribit do.
