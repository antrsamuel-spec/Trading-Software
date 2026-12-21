---
id: D-143
date: 2026-12-21
status: active
tags: [decision, chart, orderflow]
---

# D-143: Volume at every price and the numbers behind a mark

Index: [[DECISIONS]] · Plain English: [[PE-74 Judging a price level by its numbers]] · Phase: [[Phase 57 - Volume Profile]] · Builds on: [[D-142 High volume nodes and heavy absorption|D-142]], [[D-139 Footprint numbers from further out|D-139]]

> **In plain words:** the chart now writes how much was traded at every price, and every absorption mark shows the numbers it is based on.

**Reason:** owner request: judge by numbers which levels and marks matter.

| Choice | Why |
|---|---|
| A volume profile, not a market profile | The question was how much was traded at a price. A market profile counts time. The lesson explains both |
| Part of the HVN indicator, not a new one | The nodes come from the same rows; nothing is shown twice |
| On the left edge | The right edge has the orderbook profile, the node labels and the newest candles |
| Rows join (1, 2, 5, 10 ...) until a number fits; point of control and value area are found among the rows as drawn | As in the footprint. The longest bar is always the one called POC |
| Value area: 70 %, from the point of control towards the busier neighbour | The usual definition |
| Two numbers beside each mark, all seven in a card when pointing at it | Readable without hiding the candles |
| Filled circle: the low or high still holds. Ring: the price went beyond it | A fact that helps to judge, and it keeps the failures visible. The lesson warns that a fresh mark has had no time to fail |
| The line at the top counts marks and how many hold | The numbers of one mark are in its card, so they are not repeated |
| Two lessons of their own; the parts in other lessons moved there | Owner request. Lessons 3.12 to 3.15 became 3.13 and 3.15 to 3.17; ids are unchanged, so progress is kept |
