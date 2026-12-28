---
id: F-118
found: 2026-12-28
area: research
tags: [finding]
---

# F-118: What our tests of outside numbers say

Index: [[Findings]] · Phase: [[Phase 61 - Outside Numbers]] · Related: [[F-115 What our own tests of known ideas say|F-115]]

> **In plain words:** we tested whether the new numbers from outside the chart help to predict prices. Taken alone, none of them did. The lessons say so.

**What:** questions were written into `scripts/outside_study.py` before any data was loaded; no setting was changed afterwards.

| Block | Data | Outcome |
|---|---|---|
| Funds' futures positions (16 questions, 4 coins, daily, 3 years, held 5 days) | CFTC and Binance | Nothing passed. Most rows have too few cases. Solana "funds took off over 5 points": +4.5 % more than any moment, chance about 1 in 100, but from 14 reports of one coin, and one of 16 questions |
| Contract against spot (4 questions, 12 coins, hourly, 2 years, held 12 hours) | Binance | Nothing passed |
| Bitcoin as trigger or filter (6 questions, 11 coins, hourly, 2 years) | Binance | Nothing passed |

**Reading it:** three years of positions are too few to prove anything about them. The spot and Bitcoin blocks have thousands of cases, so a large effect would have shown.

**Not tested:** combinations of these measures with other rules, other holding times, the futures positions of markets other than the four coins.

**Evidence:** `python scripts/outside_study.py fetch <folder>`, then `report <folder>`. The tables are in the lessons [[AC E1.9 Another market as a condition|E1.9]], [[AC E1.10 Who holds the futures|E1.10]] and [[AC E1.11 Spot and contract|E1.11]].
