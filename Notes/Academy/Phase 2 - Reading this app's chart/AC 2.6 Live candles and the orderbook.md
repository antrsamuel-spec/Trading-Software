---
tags: [academy, lesson]
lesson: live-charts
path: required
minutes: 9
source: frontend/src/academy/lessons/p2-6-live-charts.lesson
---

# 2.6 Live candles and the orderbook

> **In plain words:** Watch the newest candle move with every trade, and read the orderbook and the trade list.

Up: [[Academy Index]] · Previous: [[AC 2.5 Several charts, indicators and resizing|Several charts, indicators and resizing]] · Next: [[AC 2.7 The desktop and its function bar|The desktop and its function bar]]

| | |
|---|---|
| Path | Phase 2 · Reading this app's chart · required, in order |
| Kind | A tool of this app |
| Time | about 9 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson 2.6 · about the Chart window tab |
| Demonstrations | 0 on the chart, 2 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

## What you will learn

1. Live candles
2. The orderbook
3. Reading the orderbook
4. More in each footprint candle
5. What it cannot do
6. Check yourself (3 questions)

## Step 1: Live candles

With **Live candle** switched on (in the chart's settings (the gear at the bottom left of its window)), the newest candle moves with every trade on Binance. The badge shows **LIVE** and how long until the candle closes.

The candle, its volume bar and the price scale flow to each new price instead of jumping. That is only drawing: the numbers above the chart are always the exact, newest ones. The prices in the top bar follow every trade too.

> [!example] In the app: Chart window tab
> The *Show me* button opens the Chart window tab and outlines the part described here.
>
> Switch live candles on or off here. The setting is remembered for each chart.

If messages stop for more than 10 seconds, the badge turns red and says **NOT LIVE**. The app then reconnects and fills in any missing candles before it continues. It never draws over a gap.

> [!warning] Careful
> A live candle is unfinished. Its close, high, low and volume can still change, so an indicator signal on it can appear and vanish again. Backtests only use finished candles ([[AC 6.6 What a backtest is, and the no-peeking rule|What a backtest is, and the no-peeking rule]]).

## Step 2: The orderbook

Choose **Orderbook** as the chart type.

> [!example] In the app: Chart window tab
> The *Show me* button opens the Chart window tab and outlines the part described here.
>
> The Orderbook chart is in this list, next to **Candles**, **Footprint** and **Heatmap**.

It has three parts:

- **Chart**: candles of 1 to 30 seconds, or of 50, 200 or 1,000 trades. The bars below show bought minus sold.
- **Orderbook**: one row per price. The middle shows orders waiting to buy (bids) and sell (asks). The outer columns show how much already traded at that price during your visit.
- **Trades**: every trade, newest first. Green was bought at the ask, red was sold at the bid. Trades of $100,000 or more are highlighted.

In a narrow chart, the trade list is hidden to make room.

> [!info] Seconds candles or trade-count candles?
> A seconds candle closes when its time is up, even if nothing traded. A trade-count candle closes after a fixed number of trades. In quiet times it takes long; in busy times many appear within seconds. That makes bursts of activity easy to see.
>
> Binance groups trades that fill at the same moment, price and side into one entry. The trade count here counts those entries.

## Step 3: Reading the orderbook

Waiting orders are promises, not trades. They can be cancelled at any moment. Ask two questions:

1. When the price reaches a large order, does the **Bought** or **Sold** column grow? Then the order was really traded against.
2. Or does the large number vanish first? Then it was cancelled.

The **Heatmap** chart ([[AC 3.6 The heatmap and the Orderbook profile - every button and colour|The heatmap and the Orderbook profile: every button and colour]]) shows the same orders over time, and the footprint ([[AC 3.8 Reading a footprint chart|Reading a footprint chart]]) shows the trades inside each candle.

> [!warning] Careful
> Watching fast screens invites fast, unplanned trades. The Orderbook chart shows what is happening now. It does not say what happens next.

## Step 4: More in each footprint candle

A footprint chart's settings (**Customise** behind the gear, or a right click on the chart) say what its cells show. Besides sold × bought, delta and total volume, you can add:

- **Columns beside the cells**: one or two more numbers for every price row (delta, total, sold or bought), each tinted by its size.
- **Single prints**: a dashed frame around price rows that only one candle of the day has traded at. The price passed there once and did not come back. It is counted over the candles whose trades are loaded, by the UTC day, so a row can lose its frame when price returns.
- **Volume clusters**: a frame around neighbouring rows of one candle that each hold several times that candle's average row. You choose how many times and how many rows.

All three are switched off until you turn them on.

**The profile beside each candle** can be switched on to the left or the right of the cells. Its bars can be made much wider than the candle: drag the slider, or type a larger number into the box beside it. The same box beside every slider takes more than the slider holds. The profile's figures can be written left or right of its bars; where the candles are too narrow for them they wait until you zoom in. **Rounded** off writes every figure in full.

## Step 5: What it cannot do

- It cannot send orders. You trade elsewhere.
- It shows Binance's own markets. For shares, gold and oil that is a contract that follows them, not the exchange where they are traded; live prices from there, or of futures such as ES and NQ, need a paid licence.
- It shows Binance's futures market only; other exchanges are not included.
- Hidden parts of orders are not visible.
- Seconds and trade-count candles start with the last 1,000 trades and grow while the screen is open. They are not stored.

## Check yourself

**1. An indicator gives a signal on the live candle, and a minute later it is gone. Why?**

- A. The app made a mistake
- B. The candle was not finished, so its values could still change
- C. The connection was lost

> [!success]- Answer
> **B. The candle was not finished, so its values could still change** Values of an unfinished candle change with every trade. A signal only counts once the candle has closed.

**2. A large bid disappears from the orderbook, and the Sold column at that price did not grow. What happened?**

- A. The order was most likely cancelled
- B. The order was filled by sellers
- C. The price went up

> [!success]- Answer
> **A. The order was most likely cancelled** If sellers had traded against it, the Sold column would have grown.

**3. The badge says NOT LIVE. What does that mean?**

- A. The market is closed
- B. No messages arrive from Binance, so the newest candle is not current
- C. Backtests stopped working

> [!success]- Answer
> **B. No messages arrive from Binance, so the newest candle is not current** The app reconnects by itself and fills the missing candles before it shows LIVE again.

---

Up: [[Academy Index]] · Previous: [[AC 2.5 Several charts, indicators and resizing|Several charts, indicators and resizing]] · Next: [[AC 2.7 The desktop and its function bar|The desktop and its function bar]]
