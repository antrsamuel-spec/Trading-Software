---
tags: [reference, sessions]
---

# CME Session Definitions

Up: [[Index]]. Code: `src/tradinglab/sessions.py`. Values: `config/contracts.toml`. Decision: [[D-009 Session definitions; holidays not modelled|D-009]].

> **In plain words:** when the US futures market is open, and to which day a trade belongs.

Applies to ES, NQ, YM and RTY. All times are US/Central (`America/Chicago`), so UTC equivalents shift with daylight saving.

| Concept | Definition |
|---|---|
| Trading week | Sunday 17:00 to Friday 16:00 |
| Trading day D | 17:00 on the previous calendar day to 16:00 on D |
| Monday's trading day | Opens Sunday 17:00 |
| Daily halt | 16:00 to 17:00, Monday to Thursday |
| RTH (regular hours) | 08:30 to 15:00 |
| ETH (overnight) | Any open time outside RTH |

## In UTC

| | Winter (CST, UTC−6) | Summer (CDT, UTC−5) |
|---|---|---|
| Session open | 23:00 | 22:00 |
| RTH open | 14:30 | 13:30 |
| RTH close | 21:00 | 20:00 |
| Session close | 22:00 | 21:00 |

## Rules

- A bar is classified by its **open time** only.
- UTC is stored; US/Central is used only for boundaries and display.
- 08:30 to 15:00 CT matches the NYSE cash session. Some platforms end equity futures RTH at 15:15 CT.

## Holidays

Modelled for 2026-01-01 to 2027-12-24: see [[Holiday Calendar]]. Outside that range a holiday can trigger a stale warning, and the warning says so.

## Source

CME E-mini S&P 500 contract specs (see [[Research Sources]]). The snapshot found was last updated March 2025; 2026 third-party guides agree.
