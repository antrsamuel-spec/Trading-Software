---
tags: [academy, lesson]
lesson: chart-layouts
path: required
minutes: 5
source: frontend/src/academy/lessons/p2-5-chart-layouts.lesson
---

# 2.5 Several charts, indicators and resizing

> **In plain words:** Show up to four charts at once, add indicators such as RSI or MACD, and resize charts and indicator panes by dragging.

Up: [[Academy Index]] · Previous: [[AC 2.4 Where the data comes from and how it is checked|Where the data comes from and how it is checked]] · Next: [[AC 2.6 Live candles and the live screen|Live candles and the live screen]]

| | |
|---|---|
| Path | Phase 2 · Reading this app's chart · required, in order |
| Kind | A tool of this app |
| Time | about 5 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson 2.5 · about the Chart tab |
| Demonstrations | 0 on the chart, 4 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

## What you will learn

1. Why more than one chart
2. Resizing
3. Indicators
4. Style and scale
5. Drawings, alarms and setups
6. Check yourself (3 questions)

## Step 1: Why more than one chart

Traders often watch the same market on several timeframes at once: a 1-hour chart for the bigger picture and a 5-minute chart for detail. Others compare two markets, such as Bitcoin and Ether, side by side. The Chart tab can show up to four charts.

> [!example] In the app: Chart tab
> The *Show me* button opens the Chart tab and outlines the part described here.
>
> Pick a layout here: one chart, two side by side, two stacked, one large with two small, three side by side, or two by two.

Each chart has its own market, timeframe, chart type, gamma levels and indicators. Tick **Same market in all charts** to change the market everywhere at once while each chart keeps its timeframe. **Enlarge** shows one chart alone; **Back to layout** returns to the others.

## Step 2: Resizing

Drag the line between two charts to make one bigger. Double-click the line, or press **Equal sizes**, to share the space evenly again. The app remembers your layout and sizes in this browser.

## Step 3: Indicators

> [!example] In the app: Chart tab
> The *Show me* button opens the Chart tab and outlines the part described here.
>
> Add moving averages, Bollinger bands, VWAP, RSI, MACD, ATR, the stochastic or volume here, and change their settings.

- **On the price**: SMA, EMA, Bollinger bands and VWAP are drawn over the candles. Their values appear in the line at the top of the chart.
- **In their own pane**: volume, RSI, MACD, ATR and the stochastic each get a pane below the price. Drag the line between two panes to make one taller. RSI and the stochastic show dotted guide lines (30/70 and 20/80).

The lessons [[AC 5.5 Moving averages and crossovers|Moving averages and crossovers]], [[AC 5.6 RSI, MACD and momentum|RSI, MACD and momentum]] and [[AC 5.3 ATR and Bollinger Bands|ATR and Bollinger Bands]] explain what these indicators measure.

> [!warning] Careful
> Indicators on the chart are for reading the chart only. A backtest never sees them: strategies use the indicators you pick in the Builder, which the engine calculates bar by bar without looking ahead.

## Step 4: Style and scale

Each chart keeps its own look:

| Control | Choices |
|---|---|
| **Style** | Candles, hollow candles (rising candles are drawn as outlines), Heikin-Ashi |
| **Scale** | Price, logarithmic (equal percentage moves look equally tall), percent |
| **Magnet** | The crosshair snaps to the close |
| **Grid** | Lines behind the chart on or off |
| **Fit** | Every loaded candle in view, price scale back to automatic |

Heikin-Ashi candles are averages that make trends easier to see. Their open and close are not real prices. The readout always shows the real ones, and backtests never use these candles.

> [!example] In the app: Chart tab
> The *Show me* button opens the Chart tab (Chart: Candles) and outlines the part described here.
>
> Choose the candle style here. The scale, magnet, grid and Fit are next to it.

The live prices at the top come from Binance about once a second, with the change over 24 hours. Click one to show that market. The market search shows each coin's price and 24-hour change as well.

## Step 5: Drawings, alarms and setups

| Tool | How |
|---|---|
| **Line** | One click at a price: a horizontal line, for example at an old high |
| **Trend** | Click the start, then the end |
| **Box** | Click one corner, then the opposite one: marks a zone |
| **Alarm** | Click a price. When the live price reaches it, a sound plays and a notice appears. The bell at the top lists your alarms |
| **Erase** | Click a drawing or an alarm to remove it |

Drawings belong to the market, not to one chart: a line drawn on 5m is at the same price and moment on 1h. Alarms work only while the page is open.

**Setup** applies a saved timeframe, style and indicators in one click. "Clean", "Scalping" and "Swing" are starting points for looking at a chart, not advice. Save your own with "Save this chart as a setup".

Press **?** for the keyboard shortcuts: 1 to 9 for the timeframe, / to search a market, H, T, B, A and E for the tools, F to fit.

> [!example] In the app: Chart tab
> The *Show me* button opens the Chart tab (Chart: Candles) and outlines the part described here.
>
> The drawing tools. Pick one, then click on the chart.

## Check yourself

**1. You want the 4-hour and the 5-minute chart of the same coin next to each other. What do you do?**

- A. Choose a two-chart layout, set one chart to 4h and the other to 5m
- B. Open the app twice
- C. Switch the timeframe back and forth

> [!success]- Answer
> **A. Choose a two-chart layout, set one chart to 4h and the other to 5m** Each chart in a layout keeps its own timeframe; "Same market in all charts" keeps them on one coin.

**2. How do you make the RSI pane taller?**

- A. Change the RSI length
- B. Drag the line between the price pane and the RSI pane
- C. Remove the volume pane

> [!success]- Answer
> **B. Drag the line between the price pane and the RSI pane** Panes are resized by dragging the line between them; the app remembers the sizes.

**3. Does adding RSI to the chart change a backtest?**

- A. Yes, the strategy uses it automatically
- B. No, chart indicators are for reading only; strategies use the Builder's indicators
- C. Only if the chart is enlarged

> [!success]- Answer
> **B. No, chart indicators are for reading only; strategies use the Builder's indicators** Backtests use the strategy's own indicators, calculated in the engine.

---

Up: [[Academy Index]] · Previous: [[AC 2.4 Where the data comes from and how it is checked|Where the data comes from and how it is checked]] · Next: [[AC 2.6 Live candles and the live screen|Live candles and the live screen]]
