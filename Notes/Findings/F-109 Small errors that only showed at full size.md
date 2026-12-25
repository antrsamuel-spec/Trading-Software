---
id: F-109
found: 2026-12-25
area: charts
tags: [finding]
---

# F-109: Small errors that only showed at full size

Index: [[Findings]] · Phase: [[Phase 58 - Options Desk and World]] · Builds on: [[D-124 Market monitor and fluid charts|D-124]]

> **In plain words:** looking at every new page at full size showed small errors that the automatic check cannot see: a chart that said 3 ships instead of 3.7, a line across a chart that meant nothing, sliders that stopped before the end. All are corrected.

**What:** at the end, every new page was looked at once at its real size instead of on an overview of many small pictures.

| Where | What was wrong | Now |
|---|---|---|
| All line and area charts with whole numbers (SHIP, FLOW, FX, equity) | The chart library cuts decimals off instead of rounding: 3.7 ships a day were shown as 3, 48.9 as 48 | `valueFormat()` in `format.ts` rounds |
| GXF, GRK | When zero gamma jumped to another price, a dashed line ran across the chart, through prices at which nothing changed its sign | The line stops and starts anew. Where the level moved far, `fieldSteps()` looks at the moments in between until it finds the jump |
| Every slider | The knob stopped 9 pixels before both ends | It reaches them |
| GXF, GRK | "now" was hard to read on green; a price of the scale stood half behind the price of the moment; a line without a visible end had no name | Readable, hidden there, and named where it was last seen |
| WIRP and other charts over many years | Single days ("Jul 2") stood between two years | Only years and months |
| GXM, OMON | The last hour before an expiry was "0 h" | Minutes |
| RGM | With zero gamma close to the price, one of the two names was missing | Both are shown |

**Evidence:** tests in `logic.test.ts`, `field.test.ts` and `options.test.ts`; every page looked at again afterwards.

**Lesson for the next phase:** look at each new page at full size before the long check, not only at the overview.
