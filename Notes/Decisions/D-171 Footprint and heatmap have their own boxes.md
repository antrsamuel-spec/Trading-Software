---
id: D-171
date: 2026-12-28
status: active
tags: [decision, ui, chart, footprint, heatmap]
---

# D-171: Footprint and heatmap have their own boxes

Index: [[DECISIONS]] · Plan: `docs/CUSTOMIZATION.md` (stage C3)

> **In plain words:** the footprint, the heatmap and the order book behind the price can now be set up in detail, in the same small boxes as the chart.

## Decided
- Footprint (right click on the chart, or "Customise every detail…"): when cells appear and how tall rows are; what is written; imbalance ratio, smallest volume and stacked runs; the busiest-price frame; cell colours; the small candle.
- Live heatmap ("Customise the heatmap…" or right click): what counts as bright, the smallest money shown, colour ramp, bid and ask, trade circles, the book at the right, the name in the background, scales, opening view and following.
- The order book behind the price is part of the chart's boxes.
- Defaults draw as before, apart from the name now also standing behind the heatmap.
- What already had a control (contrast, row grouping, trades on or off, row size, delta panes) stays where it was: nothing is offered twice.
- Stored as two new optional fields (`footprint.look`, `live.look`); older saved charts load unchanged.
