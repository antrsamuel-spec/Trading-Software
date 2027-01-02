---
tags: [academy, lesson]
lesson: chart-layouts
path: required
minutes: 9
source: frontend/src/academy/lessons/p2-5-chart-layouts.lesson
---

# 2.5 Several charts, indicators and resizing

> **In plain words:** Open up to six charts and pages as windows, move and resize them, save the arrangement as a desktop, add indicators and draw.

Up: [[Academy Index]] · Previous: [[AC 2.4 Where the data comes from and how it is checked|Where the data comes from and how it is checked]] · Next: [[AC 2.6 Live candles and the orderbook|Live candles and the orderbook]]

| | |
|---|---|
| Path | Phase 2 · Reading this app's chart · required, in order |
| Kind | A tool of this app |
| Time | about 9 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson 2.5 · about the Chart window tab |
| Demonstrations | 0 on the chart, 5 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

## What you will learn

1. Why more than one chart
2. Moving and resizing
3. Desktops
4. Indicators
5. Style and scale
6. Drawings, alarms and setups
7. Check yourself (5 questions)

## Step 1: Why more than one chart

Traders often watch the same market on several timeframes at once: a 1-hour chart for the bigger picture and a 5-minute chart for detail. Others compare two markets, such as Bitcoin and Ether, side by side. The desktop holds up to **six** windows, charts or other pages.

> [!example] In the app: Chart window tab
> The *Show me* button opens the Chart window tab and outlines the part described here.
>
> The function bar. Click it for every page and its code, or type a command such as `ETH GP`. Each page opens as a window in the middle of the desktop.

The desktop is empty at first: only your background. Each window has a title bar with its number, its colour group, its market and its name, and **Settings**, the gear at its bottom left, holds everything that can be changed about it; a chart's starts with the chart type. The outlined window is in front; keyboard shortcuts act on it.

There are four chart types:

| Chart type | What it shows |
|---|---|
| **Candles** | Live candles with indicators and drawings |
| **Footprint** | The same chart, with each candle opened into price rows of bought and sold volume |
| **Orderbook** | The orders waiting at each price, candles of a few seconds and the list of trades, live |
| **Heatmap** | How the waiting orders change over time, live, kept only while the chart is open |

Give windows the same **colour** in their title bars to change the market in all of them at once, while each chart keeps its timeframe. The square button in a title bar, or a double click on the bar, lets one window fill the desktop; press it again for the others.

## Step 2: Moving and resizing

| You want to | Do this |
|---|---|
| Move a window | Drag its title bar, or hold **Ctrl** and drag anywhere in the window |
| Resize it | Drag any of its edges or corners |
| Fit it into a place | While you drag, small pictures appear at the top: arrangements for the number of windows you have open. Drop the window on a part of one |
| Take a half or a quarter | Drag the window to an edge or a corner of the desktop |
| Bring it to the front | Click it |
| Open another chart | The function bar, or a command such as `BTC GP 1H`. It takes over the look of the chart in front |
| Close a window | **×** in its title bar |

## Step 3: Desktops

> [!example] In the app: Terminal tab
> The *Show me* button opens the Terminal tab and outlines the part described here.
>
> Your desktops. **Main** is always empty when you start. "Save as a new desktop" keeps what is on screen under a name, and from then on every change to it is kept by itself.

The app remembers each saved desktop in this browser: the windows, their places and sizes, markets and chart settings. The list also holds ready-made desktops.

> [!warning] Careful
> Every chart loads and updates its own data. If the page becomes slow with many charts, close some: live order-book charts need the most.

## Step 4: Indicators

> [!example] In the app: Chart window tab
> The *Show me* button opens the Chart window tab and outlines the part described here.
>
> Add moving averages, Bollinger bands, VWAP, Volume profile, HVN, RSI, MACD, ATR, the stochastic or volume here, and change their settings.

- **On the price**: SMA, EMA, Bollinger bands and VWAP are drawn over the candles. Their values appear in the line at the top of the chart.
- **In their own pane**: volume, RSI, MACD, ATR and the stochastic each get a pane below the price. Drag the line between two panes to make one taller. RSI and the stochastic show dotted guide lines (30/70 and 20/80).

- **Orderbook profile**: the order book behind the candles, recorded every 10 seconds while a chart shows it and kept 7 days ([[AC 3.6 The heatmap and the Orderbook profile - every button and colour|The heatmap and the Orderbook profile: every button and colour]]).
- **Volume profile**: how much was traded at every price over a range you choose, as bars at the side, with the point of control and the value area ([[AC 3.12 HVN and the volume profile|HVN and the volume profile]]).
- **HVN** (high volume nodes): the busiest price areas shaded across the chart, with the same bars ([[AC 3.12 HVN and the volume profile|HVN and the volume profile]]).
- **Heavy absorption** marks candles that took heavy selling or buying without giving way. It needs a footprint chart ([[AC 3.14 Heavy absorption, and how to judge it|Heavy absorption, and how to judge it]]).
- A footprint chart also has **Delta** and **Cumulative delta** ([[AC 3.9 Delta and cumulative delta|Delta and cumulative delta]]).

The lessons [[AC 5.5 Moving averages and crossovers|Moving averages and crossovers]], [[AC 5.6 RSI, MACD and momentum|RSI, MACD and momentum]] and [[AC 5.3 ATR and Bollinger Bands|ATR and Bollinger Bands]] explain what these indicators measure.

> [!warning] Careful
> Indicators on the chart are for reading the chart only. A backtest never sees them: strategies use the indicators you pick in the Builder, which the engine calculates bar by bar without looking ahead.

## Step 5: Style and scale

Each chart keeps its own look. All of it is in the chart's settings (the gear at the bottom left of its window), and most of it also opens with a right click on the chart:

| Control | Choices |
|---|---|
| **Style** | Candles, hollow candles (rising candles are drawn as outlines), Heikin-Ashi |
| **Scale** | Price, logarithmic (equal percentage moves look equally tall), percent |
| **Magnet** | The crosshair snaps to the close |
| **Grid** | Lines behind the chart on or off. A right click (on a footprint too) opens **Grid**, with colour, strength, thickness, line type and how far apart the lines stand, for each direction. Lines stop at bars and footprint rows |
| **Fit** | Every loaded candle in view, price scale back to automatic |

Heikin-Ashi candles are averages that make trends easier to see. Their open and close are not real prices. The readout always shows the real ones, and backtests never use these candles.

> [!example] In the app: Chart window tab
> The *Show me* button opens the Chart window tab (Chart: Candles) and outlines the part described here.
>
> Choose the candle style here. The scale, magnet and grid are next to it.

The live prices at the top come from Binance about once a second, with the change over 24 hours. Click one to show that market. The market search shows each coin's price and 24-hour change as well.

## Step 6: Drawings, alarms and setups

**Drawing tools** are opened like any other function: type `DRAW`, or click them in the function bar. One floating **drawing bar** comes out and serves every chart. Pick a tool on it, then click in whichever candle or footprint chart you want to draw on. After one drawing the bar goes back to the cursor. The bar can lie over any window, but drawings are made on charts only.

- Drag the bar by its dotted handle to anywhere on the screen. Double-click the handle to fold it away or unfold it; **×** puts it away.
- The last button, set apart from the others, opens **All drawing tools**: 31 tools in six groups. Click a name to use that tool now. Click its star to keep it on the bar or take it off. There you can also lay the bar flat or stand it upright, and **Reset** it.
- The arrow undoes the last change (Ctrl+Z; Ctrl+Y repeats it). The bin removes every drawing on the market of the chart you clicked last.
- The app remembers where the bar is and which tools it shows, in this browser.

### Changing a drawing

With the cursor, click a drawing. Round grips appear on it and a small box with its options opens:

- **Move it:** drag the drawing. Drag a grip to move only that point.
- **Change it:** colour, thickness, solid or dashed or dotted; for texts the words and the size. **A** in the colours is the theme's own colour.
- **Copy**, **Lock** (it then cannot be moved or erased by accident) and **Delete** (also the Del key).

Click an empty part of the chart, or press Esc, to let go of it.

### The tools

These are the ones used most. The rest are in the catalogue; hover a name to read how it works.

| Tool | Key | How |
|---|---|---|
| **Horizontal line** | H | One click at a price, for example at an old high |
| **Horizontal ray** | R | One click: the line starts there and runs to the right |
| **Vertical line** | V | One click at a moment, for example a news release |
| **Trend line** | T | Click the start, then the end |
| **Arrow** | W | Click the start, then the tip |
| **Parallel channel** | C | Click the start and end of one side, then the other side |
| **Text** | X | Click a place, then type |
| **Note with pointer** | N | Click what it points at, then where the text goes, then type |
| **Brush** | P | Press and draw freely. It stays active until Esc |
| **Box** | B | Click one corner, then the opposite one: marks a zone |
| **Fibonacci retracement** | G | Click the start of a move, then its end: lines at 0, 23.6, 38.2, 50, 61.8, 78.6 and 100 % of the move, measured back from its end |
| **Measure** | M | Click two points: the price change, the percent change and the number of bars between them |
| **Long or short position** | L, S | Click the entry. Drag the target and the stop, or type the risk to reward, for example 1 : 4. It shows prices and percentages |
| **Alarm** | A | Click a price. When the live price reaches it, a sound plays and a notice appears. The bell at the top lists your alarms |
| **Erase** | E | Click a drawing or an alarm to remove it |

A position drawing is a sketch on the chart. It places no order, ignores costs, and says nothing about how likely the target is.

Fibonacci levels are a drawing habit many traders share, not a law of markets. Treat a level as a price to watch, and test any idea built on it before trusting it ([[AC 6.6 What a backtest is, and the no-peeking rule|What a backtest is, and the no-peeking rule]]).

Drawings belong to the market, not to one chart: a line drawn on 5m is at the same price and moment on 1h, and in every other chart of that market. Alarms work only while the page is open.

**Setup** applies a saved timeframe, style and indicators in one click. "Clean", "Scalping" and "Swing" are starting points for looking at a chart, not advice. Save your own with "Save this chart as a setup".

Press **?** for the keyboard shortcuts: 1 to 9 for the timeframe, / to search a market, the tool keys above, Esc to stop drawing, F to fit.

> [!example] In the app: Chart window tab
> The *Show me* button opens the Chart window tab (Chart: Candles) and outlines the part described here.
>
> The drawing bar. Pick a tool, then click in any candle chart. Drag the dotted handle to move it; the last button shows every tool.

## Check yourself

**1. You want the 4-hour and the 5-minute chart of the same coin next to each other. What do you do?**

- A. Open two price charts, set one to 4h and the other to 5m
- B. Open the app twice
- C. Switch the timeframe back and forth

> [!success]- Answer
> **A. Open two price charts, set one to 4h and the other to 5m** Each chart window keeps its own timeframe; giving them one colour keeps them on one coin.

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

**4. Four charts are open and you want a trend line on chart 3. What do you do?**

- A. Open chart 3's own drawing tools
- B. Open the drawing tools (DRAW), pick the trend line, then click twice in chart 3
- C. Enlarge chart 3 first; drawing works only on one chart

> [!success]- Answer
> **B. Open the drawing tools (DRAW), pick the trend line, then click twice in chart 3** There is one drawing bar for every chart: the tool you pick works in whichever candle chart you click.

**5. A trend line is in the wrong place. How do you move it?**

- A. Delete it and draw it again; drawings cannot be changed
- B. Click it with the cursor and drag it, or drag one of its grips
- C. Drag the chart until the line fits

> [!success]- Answer
> **B. Click it with the cursor and drag it, or drag one of its grips** With the cursor active, a clicked drawing can be moved, reshaped, recoloured, copied, locked or deleted.

---

Up: [[Academy Index]] · Previous: [[AC 2.4 Where the data comes from and how it is checked|Where the data comes from and how it is checked]] · Next: [[AC 2.6 Live candles and the orderbook|Live candles and the orderbook]]
