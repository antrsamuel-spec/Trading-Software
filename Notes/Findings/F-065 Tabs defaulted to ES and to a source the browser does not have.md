---
id: F-065
found: 2026-11-30
area: interface
tags: [finding]
---

# F-065: Tabs defaulted to ES and to a source the browser does not have

Index: [[Findings]] · Decision: [[D-093 Crypto only, markets from Binance's list|D-093]]

> **In plain words:** several tabs had "ES" and "Yahoo" written in as their starting choice. With only crypto available, they opened on a market that does not exist and showed "Unknown data source 'yfinance'".

**What:** Backtest, Optimize, Portfolio, Research and Builder started on `"ES"`; `/api/meta` reported the constant `DEFAULT_SOURCE` ("yfinance") even when the service had no such adapter.

**Fix / consequence:** `defaultSymbol(meta)` (BTC, else the first market) in every tab; `MarketDataService.default_source` returns the constant only if that adapter exists, else the first one; new test `test_default_source_is_one_the_service_has`.

**Evidence:** browser backtest on BTC runs end to end ([[2026-11-30 S17 Verification]]).
