---
id: D-168
date: 2026-12-28
status: active
tags: [decision, ui, chart]
---

# D-168: Every chart setting is declared once and opens in its own box

Index: [[DECISIONS]] · Plan: `docs/CUSTOMIZATION.md`

> **In plain words:** right-click the chart and a small box opens for what you clicked; boxes open further boxes. The app's name now stands behind the candles.

## Decided
- Settings are one list (`chart/look.ts`); the boxes and the chart options are made from it, so a new setting is one line.
- Right-click: price or time scale opens its box, a candle opens Candles, anywhere else the list. Settings has **Customise every detail…**.
- Boxes can be dragged, stay open side by side, and Escape closes the newest.
- OBRIUM is behind the candles, white and faint (the text colour on a light theme); text, strength, size and place can be changed or it can be hidden.
- Only changed values are stored, inside the chart's saved style, so old saves load unchanged and saved setups carry the look.

## Not done yet
Indicators, footprint, order book, heatmap, workspace tabs (stages C2 to C5).
