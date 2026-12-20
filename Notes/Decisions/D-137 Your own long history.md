---
id: D-137
date: 2026-12-20
status: active
tags: [decision]
---

# D-137: Your own long history

Index: [[DECISIONS]] · Plain English: [[PE-68 Keeping what may disappear]] · Phase: [[Phase 51 - Your Own Data History]] · Previous: [[D-136 Spot and perpetual as one position|D-136]]

> **In plain words:** you can keep years of two important numbers on your own computer, and they are never changed afterwards.

**Reason:** the owner asked for the four tools proposed in [[Phase 47 - Documented Edges]].

| Choice | Why |
|---|---|
| New Terminal function `HIST`, no new tab | Its neighbours OI and FUND are there |
| Only for coins the user chooses | Loading every coin would take hours and much space |
| One value of open interest per hour | Enough for candles of 1 hour and longer, and 12 times smaller |
| Newest values first, then the files of the past | Only the newest can be lost: the exchange shows about 30 days |
| A saved value is never overwritten; a changed source is counted | A test must give the same result next year |
| Gaps are listed, never filled | Guessed values would be invented evidence |
| Positioning values count as known 5 minutes after they were measured, live and from files alike | [[F-091 Binance stamped its statistics early for six weeks|F-091]] |
| Tests on candles of 1 hour and longer can go back three or six years | The kept history makes that possible |
