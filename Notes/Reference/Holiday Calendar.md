---
tags: [reference, sessions, holidays]
---

# Holiday Calendar

Up: [[Sessions]] · Decision: [[D-020 Holiday calendar from secondary sources]] · Data: `config/holidays.toml`

> **In plain words:** the days on which the US futures market is closed or closes early.

**Not checked against CME** (its page timed out). Times are US/Central, for ES, NQ, YM and RTY. Coverage is 2026-01-01 to 2027-12-24; outside it, holidays are not modelled.

| Date | Holiday | Trading | Trades booked to | Sources |
|---|---|---|---|---|
| 2026-01-01 | New Year | Closed | - | 1 |
| 2026-01-19 | MLK Day | Halt 12:00 | Jan 20 | 2 |
| 2026-02-16 | Presidents Day | Halt 12:00 | Feb 17 | 2 |
| 2026-04-03 | Good Friday | Close 08:15 | - | 1 |
| 2026-05-25 | Memorial Day | Halt 12:00 | May 26 | 2 |
| 2026-06-19 | Juneteenth | Close 12:00 | Jun 22 | 1 |
| 2026-07-03 | Independence (obs.) | Close 12:00 | Jul 6 | 1 |
| 2026-09-07 | Labor Day | Halt 12:00 | Sep 8 | 2 |
| 2026-11-26 | Thanksgiving | Halt 12:00, reopen 17:00 | Nov 27 | 3 |
| 2026-11-27 | Day after | Close 12:15 | - | 3 |
| 2026-12-24 | Christmas Eve | Close 12:15 | - | 2 |
| 2026-12-25 | Christmas | Closed | - | 3 |
| 2027-01-01 | New Year | Closed | - | 3 |
| 2027-01-18 | MLK Day | Halt 12:00 | Jan 19 | 2 |
| 2027-02-15 | Presidents Day | Halt 12:00 | Feb 16 | 2 |
| 2027-03-26 | Good Friday | Closed | - | 2 |
| 2027-05-31 | Memorial Day | Halt 12:00 | Jun 1 | 2 |
| 2027-06-18 | Juneteenth (obs.) | Close 12:00 | Jun 21 | 1 |
| 2027-07-05 | Independence (obs.) | Halt 12:00 | Jul 6 | 2 |
| 2027-09-06 | Labor Day | Halt 12:00 | Sep 7 | 2 |
| 2027-11-25 | Thanksgiving | Halt 12:00, reopen 17:00 | Nov 26 | 1 |
| 2027-11-26 | Day after | Close 12:15 | - | 1 |
| 2027-12-24 | Christmas (obs.) | Closed | - | 1 |

## How the code reads a row

- **Closed:** that trading day doesn't exist, so the session the evening before stays shut too.
- **Halt or close at T:** the trading day stops at T. A Monday–Thursday evening session opens at 17:00 as usual.
- **Trades booked to:** CME counts that day's trades toward a later trade date, so bars get that date as their trading day.

Sources and disagreements: [[Research Sources]] and [[F-010 Holiday hour sources disagree]].
