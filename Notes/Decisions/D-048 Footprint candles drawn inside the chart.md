---
id: D-048
date: 2026-11-10
status: active
tags: [decision, phase-4]
---

# D-048: Footprint candles drawn inside the chart

Index: [[DECISIONS]] · Decided 2026-11-10 · Phase: [[Phase 4 - Charts, Risk and Gamma]]

Changed by [[D-131 One design, one chart|D-131]].

> **In plain words:** The footprint is now a real chart in the Chart tab, styled like the candle chart, instead of a separate table tab.

**Decision:** Footprint is a chart type in the Chart tab, drawn by a lightweight-charts custom series: a coloured cell per price row, bid x ask text when zoomed in, a yellow box on the point of control, a thin candle at the left edge, and delta and cumulative-delta panes below. The separate Footprint tab is removed.

**Why:** Owner request (2026-11-10): the table was hard to read and did not look like a chart. One chart library keeps zoom, crosshair and style identical.
