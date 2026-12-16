---
id: D-127
date: 2026-12-16
status: active
tags: [decision, terminal, options, risk]
---

# D-127: Options and stress tests in the browser

Index: [[DECISIONS]] · Plain English: [[PE-58 Options and what could go wrong]] · Phase: [[Phase 42 - Options and Risk]] · Legal: [[LG-44 Live options from Deribit - legal check|LG-44]] · Previous: [[D-126 World economy from official sources|D-126]]

> **In plain words:** the terminal shows live option prices, calculates option positions, and tests what your own positions would lose in a crash.

**Functions** (new group "Options and risk"): OMON (option chain), OVME (calculator), OVDV (volatility surface), GV (past against expected volatility), RISK (positions and stress tests). Gamma levels stay in the Chart tab, the expiry dates in the calendar, portfolios of strategies in PORT (nothing twice, D-124).

| Choice | Why |
|---|---|
| Deribit for all seven coins it lists (BTC, ETH, SOL, XRP, HYPE, AVAX, TRX) | Free, live, already used here; one connection sends the volatility of every option about once a second |
| For BTC and ETH only the options paid in the coin | By far the larger market; the second family would double every line |
| Black's formula on the future of the same expiry, interest rate 0 | It is how Deribit marks its options, so every price can be checked |
| Straight line between listed strikes; through the variance between expiries | Invents no shape; a gap stays a gap |
| Volatility stays with the strike when the price moves | Common and simple; stated in the code |
| Volatility of options longer than 30 days moves less (square root of time) | Long volatility moves less in real crises |
| Past episodes chosen by size from Binance's daily prices, from close to close | Real moves of each coin; a coin not listed then is estimated from Bitcoin and marked with "≈" |
| Positions are typed in and stay in the browser (`risk.v1`) | No exchange account, no key, nothing sent |

**"Chance of a gain"** comes from the slope of option prices over the strikes. It is called a chance by option prices, not a forecast.

**Not done:** margin and liquidation (the exchange's steps need an account), funding and fees, own expiry dates without listed options, history of the surface (Deribit gives none for free).
