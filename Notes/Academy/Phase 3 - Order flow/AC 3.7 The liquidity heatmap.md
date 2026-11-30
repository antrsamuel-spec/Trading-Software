---
tags: [academy, lesson]
lesson: heatmap
path: required
minutes: 10
source: frontend/src/academy/lessons/p3-7-heatmap.lesson
---

# 3.7 The liquidity heatmap

> **In plain words:** What the order book is, the live order-book heatmap, the heatmap behind the candles, and why bright levels are not promises.

Up: [[Academy Index]] · Previous: [[AC 3.6 Using the footprint tool|Using the footprint tool]] · Next: [[AC 4.1 Orders and how the backtester fills them|Orders and how the backtester fills them]]

| | |
|---|---|
| Path | Phase 3 · Order flow · required, in order |
| Kind | A tool of this app |
| Time | about 10 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson 3.7 · about the Chart tab |
| Demonstrations | 0 on the chart, 2 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

## What you will learn

1. The order book
2. The live heatmap
3. The heatmap behind the candles
4. Two sources for the candle chart
5. Why the heatmaps are not in backtests
6. Check yourself (4 questions)

## Step 1: The order book

Every exchange keeps an **order book**: the limit orders waiting to be filled. **Bids** are orders to buy, below the current price; **asks** are orders to sell, above it. These orders are **resting liquidity**: they wait for someone else to trade against them.

The footprint ([[AC 3.2 Reading a footprint chart|Reading a footprint chart]]) shows trades that **happened**. The order book shows orders that **are waiting**. Many of them never fill: traders move or cancel them all the time.

## Step 2: The live heatmap

Choose **Live heatmap (order book)** as the chart type. The app opens Binance's live stream of the order book and its trades and draws, every half second, a thin column: **time runs from left to right, price from bottom to top, and the colour shows how much is waiting at each price.** Dark means little, then blue, cyan, yellow and orange, and the brightest colours mean the most.

- **Bright horizontal lines** are large orders that stay in the book. When one ends abruptly before price gets there, the orders were **pulled** (cancelled). When price reaches it and it fades while many trades happen there, the orders were **filled**.
- The **green and red lines** are the best bid and best ask: where the next buyer and seller wait.
- **Circles are trades**: the bigger, the more volume. Green is buyers taking the ask, red is sellers hitting the bid; a circle with both colours had both.
- On the right, **Book now** shows the order book at this moment as bars: green bids, red asks.

Move with the mouse: the wheel zooms time, Shift + wheel (or dragging the price axis) zooms price, dragging moves the view, and a double-click returns to the newest data. **Contrast** makes thin liquidity brighter or shows only the largest orders; **Rows** adds neighbouring prices together.

> [!example] In the app: Chart tab
> The *Show me* button opens the Chart tab and outlines the part described here.
>
> Pick "Live heatmap (order book)" here. It works for every crypto market and starts recording when you open it.

The live heatmap starts empty: Binance gives no free history of the full book, so the picture begins when you open the chart. It is kept in your browser's memory for this visit only (up to 4 hours; columns older than 15 minutes are merged into 5-second steps) and is never saved.

## Step 3: The heatmap behind the candles

The **Heatmap** menu above the candle chart colours the candle chart's background by how much was resting at each price during each bar. **Brighter means more resting orders.** Bids sit below the price, asks above it. A bright horizontal streak means a lot of orders stayed at one price for a long time.

Hover over the chart to read a cell: the readout shows the average dollar amount resting in that price range during the bar.

> [!example] In the app: Chart tab
> The *Show me* button opens the Chart tab and outlines the part described here.
>
> Choose the heatmap here, above the candle chart. It works for every crypto market.

## Step 4: Two sources for the candle chart

- **Order book (live)**: the app asks Binance for its order book (1,000 price levels on each side) every 10 seconds while the chart is open, groups the orders into price rows and averages them per minute. This is detailed, but it starts when you start watching: Binance offers no free history of the full book. The app keeps what it recorded in your browser for 7 days. On the right edge of the chart, horizontal bars show the book right now: green bids, red asks.
- **Depth bands (history)**: Binance publishes a daily file with the total resting orders within 0.2, 1, 2, 3, 4 and 5 % of the price, about every 30 seconds. It reaches back two weeks in the app, but it is coarse: six wide bands per side instead of exact price levels, and today's file only appears tomorrow.

> [!warning] Careful
> Resting orders can be cancelled at any moment, and some are placed only to be seen. A bright level is a place where orders were waiting, not a promise that price will stop there.

## Step 5: Why the heatmaps are not in backtests

A backtest needs the same information for every bar. The recorded book only covers the minutes when a chart showed it, and the bands are too coarse to trade on. So the heatmaps are for looking at the market only; no strategy reads them.

> [!info] How the numbers are made
> - **Live heatmap**: the app keeps its own copy of the order book. It starts from Binance's snapshot of 1,000 price levels a side and applies every change from the stream (ten per second). If a change goes missing, it fetches the snapshot again. Prices beyond the first 1,000 levels are only known once an order there changes, so they are drawn fainter. Rows are about 0.002 % of the price (BTC 2 dollars). Colours are scaled so that the brightest 1 % of what is on screen, divided by the contrast, look fully bright.
> - **Book rows**: orders are grouped into rows the size of the footprint row (BTC 10 dollars, ETH 1 dollar, other coins about 0.02 % of the price). The 1,000 levels Binance returns usually cover only a few tenths of a percent around the price for busy markets.
> - **Averaging**: each minute stores the average of its snapshots. A bar's cell is the average over the minutes of that bar that were recorded; a row with no orders in a recorded minute counts as zero.
> - **Colour**: the colour shows dollars per unit of price, scaled so that the brightest 3 % of cells look equally bright. One huge order does not wash out everything else.
> - **Bands**: Binance's file gives the total within each distance from the price. The app subtracts neighbouring totals to get each band, averages them per bar and draws them around the bar's typical price, (high + low + close) / 3, because the file does not state the exact price it measured from.

## Check yourself

**1. What does a bright horizontal streak on the heatmap mean?**

- A. Many resting orders stayed at that price for a while
- B. Many trades happened at that price
- C. Price will reverse at that level

> [!success]- Answer
> **A. Many resting orders stayed at that price for a while** The heatmap shows waiting orders, not trades, and orders can be cancelled before price arrives.

**2. On the live heatmap, a bright line ends abruptly while price is still far away. What happened most likely?**

- A. Price traded through it
- B. The orders were cancelled (pulled)
- C. The stream stopped

> [!success]- Answer
> **B. The orders were cancelled (pulled)** Orders that are filled need trades at that price. A line that disappears without trades there was pulled.

**3. Why does the live order-book heatmap start empty?**

- A. Binance deletes old orders
- B. There is no free history of the full order book, so the app records it only while a chart shows it
- C. The browser cannot store it

> [!success]- Answer
> **B. There is no free history of the full order book, so the app records it only while a chart shows it** The heatmap behind the candles samples the book every 10 seconds and keeps 7 days; the live heatmap records every half second while it is open.

**4. Why do backtests not use the heatmap?**

- A. It is too slow
- B. The recorded history has gaps and the archive bands are coarse, so it is not available equally for every bar
- C. Binance does not allow it

> [!success]- Answer
> **B. The recorded history has gaps and the archive bands are coarse, so it is not available equally for every bar** A test that used information some bars had and others did not would not be a fair test.

---

Up: [[Academy Index]] · Previous: [[AC 3.6 Using the footprint tool|Using the footprint tool]] · Next: [[AC 4.1 Orders and how the backtester fills them|Orders and how the backtester fills them]]
