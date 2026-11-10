---
id: D-040
date: 2026-11-10
status: active
tags: [decision]
---

# D-040: 24-7 session model

Index: [[DECISIONS]] · Decided 2026-11-10

> **In plain words:** Crypto trades every hour of every day, so the program treats it as never closed and measures years in 365 days, not 252 trading days.

**Decision:** A session can be `always_open`. The market is then never closed, the trading day is the UTC calendar day, bars are labelled 'continuous' and are never shaded, cumulative delta restarts at UTC midnight, and the Sharpe ratio uses 365 days a year.

**Why:** Treating crypto with CME hours would flag weekends as closed and get the freshness rule wrong in both directions.

**Notes:** Freshness still applies: on a Saturday, crypto data an hour old is stale even though CME is shut.
