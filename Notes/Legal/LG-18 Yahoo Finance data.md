---
tags: [legal]
topic: LG-18
---

# LG-18 Yahoo Finance data

Up: [[Legal Index]] · Group: D. Third-party data · Previous: [[LG-17 Requests from people about their data|LG-17]] · Next: [[LG-19 Binance data|LG-19]]

> **In plain words:** Yahoo's terms allow personal, non-commercial use and forbid redistributing its content without written permission. So Yahoo prices are shown only to you, the owner, not to public visitors.

## The rule (Yahoo Terms of Service, read 2026-11-27)

- § 2(e): you may not access or reuse the services "for any commercial purpose" unless expressly allowed.
- § 2(h): "Unless you have explicit written permission, you must not reproduce, modify, rent, lease, sell, trade, distribute, transmit, broadcast, publicly perform, create derivative works…".
- § 2(d)(9): no collecting data "using any automated means … without our express, prior permission".
- § 2(d)(10): no database, archive or data feed that substitutes for data offered by Yahoo or its data providers.
- The yfinance library itself says it is "intended for research and educational purposes" and refers to Yahoo's terms for rights to the data; it is not affiliated with Yahoo.

## How it applies to this app

- ES, NQ, YM and RTY prices come from Yahoo through yfinance and are cached on your PC.
- **Showing them on a public website is distribution/public display to third parties**, which § 2(h) forbids without permission. This is the biggest legal risk the review found ([[F-060 Market data licences do not allow showing the data to the public|F-060]]).
- Even your own use relies on automated access (§ 2(d)(9)); for personal research that is common and rarely enforced, but it is not expressly permitted. Keep it personal and low-volume.

## What the app does

- **Owner-only data**: requests from public visitors that would show Yahoo data (charts, backtests, optimisations, robustness, portfolios, signal lab on ES/NQ/YM/RTY) are refused with an explanation. You still see everything on your PC, or on the public site after entering your owner access code ([[LG-32 Public visitors - owner-only data and read-only]]).
- Attribution where Yahoo data is shown: "Prices: Yahoo Finance, for personal use only".

## What you must do

- Keep Yahoo data private (the default). Do not change `public_data_sources` to include `yahoo`.
- For public or commercial futures data, use a licensed source (for example Databento with a redistribution licence, [[LG-21 Databento data]]).

## Sources

- Yahoo Terms of Service: https://legal.yahoo.com/xw/en/yahoo/terms/otos/index.html
- yfinance README: https://raw.githubusercontent.com/ranaroussi/yfinance/main/README.md

## Update 2026-11-30 (D-094)

Yahoo is not used by the website any more (crypto only, D-093). It remains only in the local server code and tests.
