---
id: D-147
date: 2026-12-25
status: active
tags: [decision, research, builder]
---

# D-147: One condition, every case

Index: [[DECISIONS]] · Plain English: [[PE-77 Finding out whether an idea works]] · Phase: [[Phase 60 - Edge Lab]] · Goes with: [[D-148 Many ideas at once and what luck shows|D-148]] · Rules of a trade: [[Fill Rules]]

> **In plain words:** choose any condition of the Builder and a holding time. The app finds every time it came true, shows what followed, and says how often chance does the same.

**Reason:** the owner wants people to be able to find an edge. A backtest answers "did this strategy earn?", which mixes a dozen decisions. The question before it is simpler: does anything special happen after this moment at all?

| Choice | Why |
|---|---|
| A case is exactly a trade of the Builder with a time exit: decided at the close, in at the next opening, out at the opening after the holding time, never two at once | A number here never means something else than in a backtest. A test compares them one by one |
| Compared with any moment of the same stretch, or with the same hour of the day | In a rising market everything is followed by a rise |
| Luck is measured by sliding the whole pattern of cases round the price history, not with a formula | Cases come in bunches, wild days come in bunches, markets move together. The usual formula calls a fall of 3 % in an hour "once in 1,000"; sliding says once in 27 |
| Several markets are slid together | Twelve coins that fall at the same moment are one event, not twelve |
| Judged on the first 70 %, shown on the rest. The bar rises with the number of rules tried (research log) | Otherwise one searches until something fits |
| The verdict is one of seven sentences, and "promising" never means "trade it" | People read the first line |
| "Use in a strategy" writes a draft that makes the same trades | The way from an idea to a test without retyping |

**Proof that the test is honest:** on made-up prices without any edge it raises a false alarm in 4.6 to 6.0 % of the cases (5 are allowed). The usual t-test does so in up to 81.5 %, when prices rise.

**Left out:** intervals by drawing single cases (they ignore the bunches; whole days are drawn instead), and a search over settings of one condition (that is what Optimize is for).
