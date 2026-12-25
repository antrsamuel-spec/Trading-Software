---
id: F-112
found: 2026-12-25
area: research
tags: [finding, research]
---

# F-112: What a year of stock contracts says about nights, strength and leverage

Index: [[Findings]] · Phase: [[Phase 59 - Every Market]] · Script: `scripts/market_study.py` · Used in: [[AC E3.2 Nights, weekends and the opening]], [[AC E3.3 Who is strong, and who is gaining]], [[AC E3.4 Three times a day is not three times a year]], [[AC E3.5 One bet or ten What moves together]]

> **In plain words:** we measured popular sayings with all 261 contracts. "Gaps get filled": no sign of it. "Weekend moves are taken back": no. "Buy the strongest": too early to say. "Three times the fund, three times the profit": clearly wrong over weeks.

Data: half-hour candles and payments of 261 contracts to 24 December 2026; 190 US stocks and funds without a multiple, 229 to 268 nights. Ranges are 95 % intervals, made by drawing whole days again and again.

| Question | Result |
|---|---|
| How much happens while the exchange is closed? | 42.0 % of squared movement. Usual night 3.0 %, usual session 3.6 %, weekend or holiday 3.6 % |
| Is the night or the session the better half? | Night +0.05 % (−0.17 to +0.27), session −0.09 % (−0.34 to +0.15): nothing certain |
| Does the session answer the night? | Slope 0.015 (−0.09 to +0.13); without the common move 0.008 (−0.07 to +0.09): no |
| Does Sunday noon know Monday's opening? | Link 0.51 over 48 weekends; what was left on Monday: 1.23 of the move (0.38 to 1.96). Not taken back |
| Do the strongest of last month win the next week? | +0.95 % (−1.20 to +2.99), 32 weeks: nothing certain, and a year is far too short to know |
| Do leveraged funds deliver? | Every day: yes (slope 1.98 to 2.01, 3.0). Over weeks: no. SOXL −21.5 % and SOXS −36.8 % while the chip makers went nowhere |
| What does holding cost? | US stocks +2.4 % a year in the middle, commodities +13.5 %, Bitcoin +3.6 % (plus: longs pay) |
| When is there trade? | 52 % of all dollars in the 19 % of the time in which the exchange is open; weekends 4.7 % in 28 % |
| How many independent bets are 78 busy stocks? | 2.4 (average correlation 0.42 over 90 sessions) |

**Nothing here is a trade.** The numbers are used in the lessons to show how to ask.
