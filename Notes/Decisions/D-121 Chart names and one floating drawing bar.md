---
id: D-121
date: 2026-12-14
status: active
tags: [decision, chart]
---

# D-121: Chart names and one floating drawing bar

Index: [[DECISIONS]] · Plain English: [[PE-52 Clear chart names and one drawing bar]] · Phase: [[Phase 35 - Chart Names and Drawing Bar]] · Finding: [[F-078 Chart types hard to tell apart|F-078]] · Previous: [[D-120 Quant 7 research craft and microstructure|D-120]] · Builds on: [[D-108 Drawings alarms shortcuts setups|D-108]]

Changed by [[D-131 One design, one chart|D-131]].

Changed by [[D-132 A quieter, professional design|D-132]].

> **In plain words:** every chart now says what it is, the five chart types have names that can't be mixed up, and one floating drawing bar (like TradingView's) works on every chart. You choose which tools it shows.

**Owner request (2026-12-14):** "Name all the labels correctly on the charts ... I don't get confused when there are multiple orderbook chart selections or multiple heatmap chart selections. Then make the drawing tools bar exactly like the one on trading view, which floats around ... only that floating part, which I can use to draw on multiple charts ... not one for each separate chart. And in the bar, I can edit the tools that are displayed."

**Decisions:**
- **One set of names** (`CHART_VIEWS` in `academy/parse.ts`), used by the Chart menu, the chart titles, the Academy and its notes:
  - Candles
  - Candles + order-book history (was "Candles + order book")
  - Footprint
  - Live ladder + trades (was "Live screen (ladder + trades)")
  - Live order-book heatmap (was "Live heatmap (order book)")

  Only one name says "heatmap" and only one says "history"; `drawBar.test.ts` checks this. The heatmap line under the candles says "Order-book history:".
- **Chart titles:** with more than one chart, each chart's toolbar starts with its number and type (for example "2 Live order-book heatmap"). The number of the active chart (the one clicked last, which shortcuts act on) is highlighted. The tooltip says what the type shows. Clicking the title opens that chart's settings.
- **One floating drawing bar** for the whole Chart tab (`DrawingBar.tsx`), replacing the per-chart tool buttons:
  - **How it works:** the tool is held by the Chart tab; a click in any candle chart uses it. After one drawing the bar returns to the cursor, as before.
  - **Moving it:** the bar is dragged by its dotted handle (the drag listens on the window, not pointer capture). Double-clicking the handle folds it.
  - **Editing it:** the pencil opens a list to show or hide each tool; the cursor cannot be hidden. The same list lays the bar flat or stands it upright, and Reset restores it.
  - **Clearing:** the bin removes the drawings of the market of the chart clicked last.
  - **Saved settings:** stored as `chart.drawbar.v1` (listed in `STORAGE_KEYS` and on storage page 07). Privacy version 2.5, updated 2026-12-14.
  - **Where it appears:** only when a chart shows candles. It is kept inside the window when the window shrinks. Its first place is just inside the first chart's price area.
- **New tools**, so the bar is worth editing:
  - horizontal ray (R)
  - vertical line (V)
  - Fibonacci retracement (G): levels 0-1 at 0.236/0.382/0.5/0.618/0.786, 0 at the end of the move, labelled with prices
  - measure (M): price change, percent and bars

  Hidden tools keep their keys. The keys were chosen so they don't clash with F (fit), the digits, / or ?. The Fibonacci text in the lesson says levels are a convention, not a law; no trading advice.
- Shortcut keys for tools now live in the Chart tab, so they work for every chart. Esc stops drawing.

**Not done:** text notes, brushes, channels and other TradingView tools. Drawings are still one colour (the theme's accent; measurements use the up/down colours).
