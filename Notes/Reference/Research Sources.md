---
tags: [reference, sources]
---

# Research Sources

Up: [[Index]]. All consulted 2026-11-09.

> **In plain words:** the web pages consulted on the first day, and whether they could be read.

## Roll date ([[DECISIONS]] D-008)

| Source | Finding | Status |
|---|---|---|
| [CME roll dates](https://www.cmegroup.com/trading/equity-index/rolldates.html) | Primary source | **Timed out twice, unread** |
| [investingLive, 2026-06-15](https://investinglive.com/stock-market-update/us-equity-index-futures-roll-to-september-today-june-contracts-near-expiry-what-you-need-20260615/) | Monday before third Friday; June 15, 2026 roll | Read |
| [FuturesHive, updated 2026-10-05](https://www.futureshive.com/blog/futures-rollover-dates-explained) | Same rule; 2026 rolls Mar 16, Jun 15, Sep 14, Dec 14 | Read |
| [DTN, 2022](https://iqhelp.dtn.com/cme-changes-lead-month-roll-procedure/) | Procedure amended effective 2022-06-12; new rule shown only in an image | Read |

The sources disagree on June 2026 expiry: investingLive says Friday June 19; FuturesHive says Thursday June 18 because of Juneteenth. The roll date is unaffected, but Phase 2 should not rely on the third Friday as an exact expiry.

## Trading hours

| Source | Finding |
|---|---|
| [CME E-mini S&P 500 contract specs](https://cmegroup.com/markets/equities/sp/e-mini-sandp500.contractSpecs.html) | Globex Sunday 17:00 to Friday 16:00 CT, daily halt 16:00 to 17:00 CT. Snapshot last updated March 2025. |
| [CME 24/7 client update](https://www.cmegroup.com/globex/files/client-update-24-7-trading.pdf) | 24/7 expansion for certain products; no evidence ES is included |
| [CrossTrade 2026 hours guide](https://crosstrade.io/blog/cme-trading-hours-2026) | Agrees with the CME specification |

## Holiday hours ([[D-020 Holiday calendar from secondary sources|D-020]])

| Source | Checked by the site | Covers |
|---|---|---|
| [CME holiday hours](https://www.cmegroup.com/trading-hours.html) | Official | **Timed out twice, unread** |
| [MarketFramework](https://www.marketframework.com/tools/futures-holiday-hours) | Against CME, 2026-11-05 | Thanksgiving 2026 onward, most 2027 |
| [ChartWatch](https://chartwatch.tv/cme-holiday-schedule) | October 2026 | Late 2026; says 2027 not published |
| [helloweekends 2026](https://www.helloweekends.com/hours/cme-holiday-calendar-2026) and [2027](https://www.helloweekends.com/hours/cme-holiday-calendar-2027) | 2026-09-26 | All of 2026 and 2027 |
| [EdgeClear](https://edgeclear.com/exchange-holiday-hours/) | Not stated | Labor Day 2026 hours; other dates only |

## Yahoo limits

| Source | Finding |
|---|---|
| [yfinance wiki](https://github-redirect.dependabot.com/ranaroussi/yfinance/wiki/Ticker) | 1m 7 days within last 30; up to 90m 60 days; 1h 730 days |
| Live probes | See [[Data Sources]]; these set the values actually used |

## Software integrity

Lightweight Charts 5.2.1 tarball SHA-512 equals the npm registry's `dist.integrity`. Bundle SHA-256: `e21cc5caa0226ef30bd8549c50b9ef926615f2a4ee6b4e486353477a55f598cf`.
