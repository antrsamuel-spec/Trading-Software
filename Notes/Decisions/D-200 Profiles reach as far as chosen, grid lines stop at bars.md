---
id: D-200
date: 2027-01-02
status: active
tags: [decision, charts]
---

# D-200: profiles reach as far as chosen, grid lines stop at bars

Index: [[DECISIONS]]

> **In plain words:** you can say how far up and down the volume bars at the side go, and the background lines no longer run through bars.

## Decided
- Volume profile and HVN have **Prices covered**: their candles' prices (as before), all prices on screen, or a percentage above and below the price. The last two count every loaded candle that traded there, whatever the range says.
- Grid lines are covered over the whole of a footprint's rows (the gaps and the space beside figures too), under profile bars including long ones and the gaps between rows, and under volume bars over a moving background.
- The grid box stands in the footprint's box as well.
- Thickness had no effect before, because the chart library draws grid lines one pixel wide. A thickness over 1 or a chosen spacing is now drawn by the app (`chart/gridLayer.ts`). A chosen price step applies to the price pane.

## Why
The owner's request of 2 January 2027.
