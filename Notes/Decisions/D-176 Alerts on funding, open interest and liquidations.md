---
id: D-176
date: 2026-12-29
status: active
tags: [decision, alerts]
---

# D-176: Alerts on funding, open interest and liquidations

Index: [[DECISIONS]] · OBRIUM item 7

> **In plain words:** the bell can also warn about the funding rate, a change in open positions, and forced closings.

## Decided
- Funding and forced orders come from one Binance stream; open interest is asked once a minute, with the last day's history first. Same addresses as before.
- Forced orders count only from when the page opened: Binance offers no history of them. The form says so.
- A headline, trade or event already answered does not fire again when its feed drops and returns.
