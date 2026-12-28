---
id: F-120
found: 2026-12-28
area: research
tags: [finding]
---

# F-120: What our tests of money, mood and attention say

Index: [[Findings]] · Phase: [[Phase 62 - Money and Mood]] · Related: [[F-118 What our tests of outside numbers say|F-118]]

> **In plain words:** we tested whether money in the system, the fear and greed number or people reading about a coin said anything about the next days. None did.

**What:** 17 questions written into `scripts/money_study.py` before any result was looked at; ten coins together, daily candles, September 2023 to 25 December 2026.

| Block | Outcome |
|---|---|
| Liquidity (8) | Nothing passed. Over five days all four results point the opposite way from the popular story, none beyond chance |
| Fear and greed (6) | Nothing passed. "Above 80": +5.9 % in five days, chance 3 in 100, but 11 entry days in five short periods of a rising market and none in the held-back part |
| Attention (3) | Nothing passed |

**Reading it:** these figures change slowly or cluster in time, and ten coins move together. Three years hold few independent moments, so only a very large effect could have shown.

**Evidence:** `python scripts/money_study.py fetch <folder>`, then `report <folder>`. Tables in [[AC E1.12 Dollar liquidity|E1.12]] and [[AC E1.13 Fear, greed and attention|E1.13]].
