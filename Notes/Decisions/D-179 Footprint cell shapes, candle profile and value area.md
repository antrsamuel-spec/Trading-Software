---
id: D-179
date: 2026-12-29
status: active
tags: [decision, footprint]
---

# D-179: Footprint cell shapes, a profile per candle and its value area

Index: [[DECISIONS]] · Workspace stage W4 (`docs/WORKSPACE.md`)

> **In plain words:** you can choose what the footprint's little boxes look like, show a small volume bar chart beside each candle, and mark the prices where most trading happened.

## Decided
- Cells are boxes (as before), bars as long as the volume, or sold to the left and bought to the right of the middle. Bars are measured against the busiest row on screen or of the candle.
- A profile can stand left or right of the cells, take 10 to 60 % of the candle, and show total volume or delta.
- The value area grows from the busiest row towards the larger neighbour until it holds the chosen share (70 % by default); shown as lines, dimmed rows outside, or both.
- All off or as before until chosen.
