---
tags: [verification]
date: 2026-11-16
---

# 2026-11-16 S14 Verification

Up: [[Index]] · Session: [[2026-11-16 S14 Layouts and colours]]

> **In plain words:** every layout and the light theme were switched on in a real browser; the charts changed colour, the settings survived a page reload, and "restore defaults" brought everything back.

| Check | Result |
|---|---|
| `python run.py test` | 545 Python tests passed; TypeScript clean; 40 frontend tests passed (6 new: presets complete, overrides, readable button text, colour helpers) |
| `scripts/ui_check.mjs` | 89 PASS, 0 FAIL |

## Appearance checks

```
PASS  risk section appears with ATR stop and 2R target defaults
PASS  BTC footprint candles drawn in the chart (buyer and seller colours, readout with POC)  ->  {"green":2466,"red":5925} | BTC 15m footprint2026-11-14 09:45 CSTO 65701.5H 65934.2L 65504.9C 65718.5V 4.6kΔ -209Cum Δ
PASS  ETH footprint candles drawn in the chart (buyer and seller colours, readout with POC)  ->  {"green":1480,"red":6539} | ETH 15m footprint2026-11-14 09:45 CSTO 1840.64H 1845.59L 1833.60C 1840.39V 72kΔ -2.3kCum Δ
PASS  appearance page: 5 layouts, 6 themes, 14 colour pickers  ->  5 / 6 / 14
PASS  Top tabs layout: sections move into the top bar, no ribbon
PASS  Wide sidebar layout shows names and descriptions  ->  220 px
PASS  light theme applies to the page  ->  #f6f5f1 | rgb(246, 245, 241)
PASS  charts follow the theme (light chart background)  ->  [255,255,255]
PASS  a custom colour applies everywhere  ->  #ff00ff
PASS  layout and colours are remembered after a reload
PASS  restore all defaults  ->  #f0b90b ribbon
```

## Screenshots

![[2026-11-16-s14-appearance.png]]
![[2026-11-16-s14-layout-tabs.png]]
![[2026-11-16-s14-theme-paper.png]]
