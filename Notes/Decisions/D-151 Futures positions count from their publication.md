---
id: D-151
date: 2026-12-27
status: active
tags: [decision, data, legal]
---

# D-151: Futures positions count from their publication

Index: [[DECISIONS]] · Plain English: [[PE-78 Looking outside the chart]] · Phase: [[Phase 61 - Outside Numbers]] · Legal: [[LT 08 Data sources]]

> **In plain words:** the US regulator publishes who is betting which way in the futures market. The numbers are a few days old when they appear. A test uses them only from the day they really appeared.

**Source:** the Commitments of Traders reports of the CFTC (`publicreporting.cftc.gov`), a public authority of the United States. No key, no account. 19 markets: four coins, stock indexes, currencies, the ten-year bond, metals and energy.

| Choice | Why |
|---|---|
| Futures only, net in percent of all open contracts | Comparable over time and between markets |
| Each report is stamped with its publication, 15:30 New York | The positions are days older than what anybody knew |
| Delays of 2023 (a cyber incident at a data firm), of January 2025 and of the government shutdown of 2025 are listed by hand | Reports of those weeks appeared up to seven weeks late |
| Around US holidays two business days are added | Too late is harmless, too early would read the future |
| Nothing before 2023 | The publication days of older reports were not checked |
| "Unusual" means against the group's own last twelve months | A level that is ordinary in one market is extreme in another |
| The app asks the CFTC directly from the browser | Same way as other public figures; named in the privacy text |

Checked with `tests/test_cftc.py`: publication is never before the report, always in order, and the release days announced for 2027 match the rule.
