---
id: F-122
found: 2026-12-28
area: research
tags: [finding]
---

# F-122: What the tests of lesson claims showed

Index: [[Findings]] · Phase: [[Phase 64 - Deeper Lessons]] · Decision: [[D-158 A claim a lesson repeats is counted first|D-158]] · Related: [[F-121 The strongest ideas kept little of their advantage|F-121]]

> **In plain words:** we counted what several popular sayings about options and the economy claim. Some held within a day or a month, none of them told what comes next.

**What:** ten questions written into `scripts/depth_study.py` before any result was looked at. Bitcoin and Ether, 2022 to 25 December 2026.

| Saying | What the count showed |
|---|---|
| Round prices hold the price | Daily highs and lows were not more frequent there; on Bitcoin's 1,000 grid rarer than on all 19 moved grids |
| Calm before an expiry, wild after | Calmer before monthly expiries, and calm after too |
| Falling volatility lifts the price | Same day yes, next day and next five days no |
| (no saying) Rising volatility | The next day was wilder than even the higher index expected |
| The expected range fails in wild times | Share inside stayed near 80 % in calm and wild thirds |
| The jobs report moves the market | Its hour was about half again as wide; the next hour was not |
| The oil report moves oil | A little wider; only 39 releases, a hint |
| Rising real yields or a strong dollar sink Bitcoin | In the same month a little; the sign turned one month later |
| Short loans tell where the policy rate goes | About twice as close as "stays as today", still often a step off |

**One change after looking:** for expiries, all other Fridays were added as a comparison, because the measure lies below 1 on ordinary days too.

**Evidence:** `python scripts/depth_study.py fetch <folder>`, then `report <folder>`.
