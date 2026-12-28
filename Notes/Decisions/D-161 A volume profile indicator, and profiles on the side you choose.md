---
id: D-161
date: 2026-12-28
status: active
tags: [decision, ui, chart, indicators]
---

# D-161: A volume profile indicator, and profiles on the side you choose

Index: [[DECISIONS]] · Builds on: the HVN indicator (D-142, D-143) · Requested by the owner; part of OBRIUM item 20.

> **In plain words:** the chart can now show how much was traded at each price, over a range you pick. The bars stand on the right and no longer lie over the candles. You can move them to the left, make them wider or fainter, and switch the numbers off.

- **New indicator "Volume profile".** Range: on screen, last N candles, today (UTC) or this week (UTC). Settings: price rows, value area % (70 by default), side, width, numbers, lines (none, point of control, or also value area high and low), strength.
- **HVN** gets side, numbers and strength too. Its default side is now **right**, also for charts saved before (they had no side stored).
- **Room on the right.** A right-hand profile reserves free space, held in pixels, so zooming keeps it and a narrower chart recalculates it. Somebody looking at older candles is not scrolled back.
- **Both on the same side:** the bars are drawn once, by the Volume profile; HVN keeps its shaded nodes.
- **Honest source.** The readout says "from trades" or "estimated from candles" (volume spread evenly from low to high), and "loaded candles only" when the day or week is not loaded in full.

## Not done yet (rest of item 20)

Fixed range picked by dragging, developing point of control, composite profiles, buy/sell split.

## Limits

- With numbers on, rows join until a number fits, so a tag on a bar can sit on a wider row than the figure in the readout.
- Today and This week use UTC days, not an exchange session.
