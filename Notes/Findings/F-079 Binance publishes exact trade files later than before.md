---
id: F-079
found: 2026-12-16
area: orderflow
tags: [finding]
---

# F-079: Binance publishes exact trade files later than before

Index: [[Findings]] · Earlier: [[F-036 Order-flow tests failed before Binance published yesterday|F-036]] · Phase: [[Phase 38 - Market Monitor]]

> **In plain words:** the complete list of a day's trades now comes out about a day later than it used to. Until then, the footprint's default day and the order-flow backtest showed an error. Both now use the newest day that is out.

**What:** At 05:30 UTC on 2026-12-16 the per-fill files for 14 and 15 December did not exist. The files for 11 to 13 December appeared between 07:30 and 08:35 UTC, two mornings after the day. The backtest stepped back only one day (F-036), and the footprint opened on "two days ago", so both failed every day until about 08:30 UTC. The footprint's message also blamed the live feed.

**Fix / consequence:**
- The backtest window ends on the newest published day, up to four days earlier than usual, and says so.
- The footprint opens on the newest day that should be out, and an unpublished day gets a message that names the newest complete day.
- Texts and lessons say "one or two mornings later".

**Evidence:** full `ui_check.mjs` run of 2026-12-16 (failures), file dates read from data.binance.vision, test `test_unpublished_latest_day_shifts_the_window_back`.
