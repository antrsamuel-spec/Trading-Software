---
tags: [legal]
topic: LG-20
---

# LG-20 Deribit data

Up: [[Legal Index]] · Group: D. Third-party data · Previous: [[LG-19 Binance data|LG-19]] · Next: [[LG-21 Databento data|LG-21]]

> **In plain words:** Deribit's terms limit its market data, and anything derived from it, to personal use. Gamma levels and DVOL are therefore shown only to you.

## The rule

- Deribit's Exchange Membership Terms (version of 26 January 2026) define *Market Data* and *Derived Data* and state that their use "is for personal use only" (clause 4.6 since the 2021 update).
- Deribit's API usage policy is stricter with unauthenticated requests ("more likely to result in an IP ban") and asks for moderate use.
- The full terms page could not be retrieved automatically during this review (it refused automated access), so the clause is known from Deribit's own announcement and search results; read it yourself once.

## How it applies to this app

- Gamma levels, the per-strike panel, the hourly snapshot recorder and DVOL (positioning) come from Deribit's public API.
- The gamma levels are **Derived Data**. Showing them to the public goes beyond personal use ([[F-060 Market data licences do not allow showing the data to the public|F-060]]).

## What the app does

- Gamma and DVOL are **owner-only** for public visitors (not configurable to public, because the terms leave no room).
- The recorder stays a personal archive on your PC.
- Requests stay moderate (one snapshot a minute at most for the chart, one per hour for the recorder).

## What you must do

Read clause 4.6 of the current Deribit terms once (link below) and keep gamma private.

## Sources

- Deribit terms update (2021), adding Market Data and Derived Data: https://insights.deribit.com/exchange-updates/deribit-updates-terms-of-service-as-of-29-january-2021/
- Deribit Exchange Membership Terms: https://support.deribit.com/hc/en-us/articles/25944532191645-Deribit-Exchange-Membership-Terms-Deribit-FZE
- Deribit API usage policy: https://docs.deribit.com/articles/api-usage-policy

## Update 2026-11-30 (D-094)

Deribit options data (gamma levels, DVOL for BTC and ETH) is now fetched by each visitor's browser for their own use (D-094), which matches Deribit's personal-use terms better than showing it to visitors from your PC.
