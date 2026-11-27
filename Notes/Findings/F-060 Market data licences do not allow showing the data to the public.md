---
id: F-060
found: 2026-11-27
area: legal
tags: [finding]
---

# F-060: Market data licences do not allow showing the data to the public

Index: [[Findings]] · Legal review: [[Legal Index]]

> **In plain words:** Yahoo's and Deribit's terms allow personal use only, and Binance's free datasets allow non-commercial personal research and education; the public site showed all of it to anyone. Visitors now get only what the licences allow; the owner still sees everything.

**What:** reading the providers' terms during the legal review (2026-11-27):
- Yahoo ToS § 2(h): no distributing, transmitting or publicly performing content without written permission; § 2(e) no commercial use ([[LG-18 Yahoo Finance data]]).
- Deribit Exchange Membership Terms: Market Data and Derived Data "for personal use only" ([[LG-20 Deribit data]]).
- Binance Vision Dataset Terms v1.0 (26 Aug 2026): CC BY-NC-SA 4.0; permitted uses limited to academic research, non-monetised open education and purely personal backtesting; no hosting of the data or derived feeds; attribution and share-alike required ([[LG-19 Binance data]]).
Since [[D-089 Vercel hosts the interface, the engine stays on the PC|D-089]], anyone with the address could view ES/NQ/YM/RTY prices, gamma levels and every Binance-based view.

**Fix / consequence:** every data source passes one gate (`require_data` in `src/tradinglab/legal.py`) at its entry point (bar service, trade service, gamma route, positioning service). Public visitors are refused Yahoo, Deribit and Databento data always, Binance data unless the owner opens it in `config/legal.toml`; the owner sees everything locally or with the access code ([[D-091 Legal framework and public access|D-091]]). Attribution lines added under charts and results ([[LG-22 Attribution summary]]).

**Evidence:** [[2026-11-27 S16 Verification]].
