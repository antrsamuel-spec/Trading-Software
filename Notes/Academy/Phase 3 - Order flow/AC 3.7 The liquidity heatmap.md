---
tags: [academy, lesson]
lesson: heatmap
path: required
minutes: 7
source: frontend/src/academy/lessons/p3-7-heatmap.lesson
---

# 3.7 The liquidity heatmap

> **In plain words:** What the order book is, how the heatmap draws where resting orders sat, its two sources, and why bright levels are not promises.

Up: [[Academy Index]] · Previous: [[AC 3.6 Using the footprint tool|Using the footprint tool]] · Next: [[AC 4.1 Orders and how the backtester fills them|Orders and how the backtester fills them]]

| | |
|---|---|
| Path | Phase 3 · Order flow · required, in order |
| Kind | A tool of this app |
| Time | about 7 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson 3.7 · about the Chart tab |
| Demonstrations | 0 on the chart, 1 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

## What you will learn

1. The order book
2. What the heatmap shows
3. Two sources
4. Why the heatmap is not in backtests
5. Check yourself (3 questions)

## Step 1: The order book

Every exchange keeps an **order book**: the limit orders waiting to be filled. **Bids** are orders to buy, below the current price; **asks** are orders to sell, above it. These orders are **resting liquidity**: they wait for someone else to trade against them.

The footprint ([[AC 3.2 Reading a footprint chart|Reading a footprint chart]]) shows trades that **happened**. The order book shows orders that **are waiting**. Many of them never fill: traders move or cancel them all the time.

## Step 2: What the heatmap shows

The heatmap colours the chart's background by how much was resting at each price during each bar. **Brighter means more resting orders.** Bids sit below the price, asks above it. A bright horizontal streak means a lot of orders stayed at one price for a long time.

Hover over the chart to read a cell: the readout shows the average dollar amount resting in that price range during the bar.

> [!example] In the app: Chart tab
> The *Show me* button opens the Chart tab and outlines the part described here.
>
> Choose the heatmap here, above the candle chart. It works for every crypto market.

## Step 3: Two sources

- **Order book (live)**: the app asks Binance for its order book (1,000 price levels on each side) every 10 seconds while the chart is open, groups the orders into price rows and averages them per minute. This is detailed, but it starts when you start watching: Binance offers no free history of the full book. The app keeps what it recorded in your browser for 7 days. On the right edge of the chart, horizontal bars show the book right now: green bids, red asks.
- **Depth bands (history)**: Binance publishes a daily file with the total resting orders within 0.2, 1, 2, 3, 4 and 5 % of the price, about every 30 seconds. It reaches back two weeks in the app, but it is coarse: six wide bands per side instead of exact price levels, and today's file only appears tomorrow.

> [!warning] Careful
> Resting orders can be cancelled at any moment, and some are placed only to be seen. A bright level is a place where orders were waiting, not a promise that price will stop there.

## Step 4: Why the heatmap is not in backtests

A backtest needs the same information for every bar. The recorded book only covers the minutes when a chart showed it, and the bands are too coarse to trade on. So the heatmap is for looking at the market only; no strategy reads it.

> [!info] How the numbers are made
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

**2. Why does the live order-book heatmap start empty?**

- A. Binance deletes old orders
- B. There is no free history of the full order book, so the app records it only while a chart shows the heatmap
- C. The browser cannot store it

> [!success]- Answer
> **B. There is no free history of the full order book, so the app records it only while a chart shows the heatmap** The app samples the book every 10 seconds from the moment you switch the heatmap on and keeps 7 days.

**3. Why do backtests not use the heatmap?**

- A. It is too slow
- B. The recorded history has gaps and the archive bands are coarse, so it is not available equally for every bar
- C. Binance does not allow it

> [!success]- Answer
> **B. The recorded history has gaps and the archive bands are coarse, so it is not available equally for every bar** A test that used information some bars had and others did not would not be a fair test.

---

Up: [[Academy Index]] · Previous: [[AC 3.6 Using the footprint tool|Using the footprint tool]] · Next: [[AC 4.1 Orders and how the backtester fills them|Orders and how the backtester fills them]]
