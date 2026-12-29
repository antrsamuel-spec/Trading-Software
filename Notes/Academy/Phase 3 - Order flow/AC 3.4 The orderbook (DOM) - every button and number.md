---
tags: [academy, lesson]
lesson: dom-buttons
path: required
minutes: 13
source: frontend/src/academy/lessons/p3-04-dom-buttons.lesson
---

# 3.4 The orderbook (DOM): every button and number

> **In plain words:** Each control of the Orderbook chart, what its choices change, and what every number on it means.

Up: [[Academy Index]] · Previous: [[AC 3.3 Who is trading, and why they do it|Who is trading, and why they do it]] · Next: [[AC 3.5 Reading the orderbook like a professional|Reading the orderbook like a professional]]

| | |
|---|---|
| Path | Phase 3 · Order flow · required, in order |
| Kind | A tool of this app |
| Time | about 13 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson 3.4 · about the Chart window tab |
| Demonstrations | 0 on the chart, 6 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC 3.2 What happens inside the order book|What happens inside the order book]] and [[AC 2.6 Live candles and the orderbook|Live candles and the orderbook]]

> [!abstract]- Words used here
> - **Aggressive**: Trading right now at a price that is already waiting.
> - **Ask**: A waiting order to sell.
> - **Bid**: A waiting order to buy.
> - **Delta**: Coins bought aggressively minus coins sold aggressively.
> - **Edge**: A reason why your trades should earn money on average, after costs.
> - **Spread**: The gap between the highest bid and the lowest ask.
> - **Tick**: The smallest step a price can move.

## What you will learn

1. What you are looking at
2. The status line: look here first
3. Setting 1: Candles
4. Setting 2: Price rows
5. Setting 3: Trades from
6. The five columns of the orderbook
7. The trade list
8. Check yourself (4 questions)

## Step 1: What you are looking at

The **orderbook** lists the orders waiting at each price. Traders also call it the DOM (depth of market) or the ladder. Choose **Orderbook** as the chart type: it shows candles of a few seconds, the orderbook and a list of trades.

> [!example] In the app: Chart window tab
> The *Show me* button opens the Chart window tab (Chart: Orderbook) and outlines the part described here.
>
> The guide has switched the first chart to the Orderbook chart. You can always change it back in this menu.

## Step 2: The status line: look here first

> [!example] In the app: Chart window tab
> The *Show me* button opens the Chart window tab (Chart: Orderbook) and outlines the part described here.
>
> If this is not "Live from Binance", do not trust anything else on the screen.

| Text | Meaning |
|---|---|
| Live from Binance | Messages are arriving |
| Connecting to Binance… | Opening the connection, or waiting for the first order book |
| The stream skipped updates | A change was missed and the book is being reloaded |
| Connection to Binance lost | The app tries again by itself |
| No update for … s | Nothing has arrived for more than 10 seconds, so the picture is old |

Above the orderbook you see:

- **Price** in green if the last trade was a buy at the ask, in red if it was a sell at the bid.
- **Spread**: lowest ask minus highest bid. A wide spread means trading costs more right now.
- **Last minute**: dollars bought and sold by aggressive traders, and trades per second.

The three settings below are in the chart's settings (the gear at the bottom left of its window).

## Step 3: Setting 1: Candles

> [!example] In the app: Chart window tab
> The *Show me* button opens the Chart window tab (Chart: Orderbook) and outlines the part described here.
>
> Choose how long each small candle lasts, in seconds or in trades.

| Choice | Closes after | Good for | Weak at |
|---|---|---|---|
| 1 second | 1 second | Seeing a single burst | Very noisy |
| 5 seconds | 5 seconds | A balanced start | Hides bursts in quiet times |
| 15 or 30 seconds | 15 or 30 seconds | The shape of the last hour | Too slow for single orders |
| 50 trades | 50 trade entries | Bursts of activity | Many candles in busy times |
| 200 trades | 200 trade entries | A cleaner view of bursts | Slow in quiet markets |
| 1,000 trades | 1,000 trade entries | The longer rhythm | Needs a busy coin |

**Seconds candles** show time evenly. **Trade candles** show activity evenly: ten candles in a minute means the market is busy. A seconds candle with no trades is drawn flat.

The bars below the candles are **delta**: bought minus sold in that candle.

## Step 4: Setting 2: Price rows

> [!example] In the app: Chart window tab
> The *Show me* button opens the Chart window tab (Chart: Orderbook) and outlines the part described here.
>
> Choose how many price steps one row of the orderbook covers.

A **tick** is the smallest price step. Bitcoin futures move in ticks of $0.10.

| Choice | One Bitcoin row covers | What it does |
|---|---|---|
| Automatic | about 0.002 % of the price, for example $2 | A sensible default for any coin |
| 1 tick | $0.10 | Every price. Very jumpy on Bitcoin |
| 10 ticks | $1 | Detail near the price |
| 50 or 100 ticks | $5 or $10 | Larger zones, calmer numbers |
| 500 ticks | $50 | The big picture only |

Bigger rows **add up** all orders inside them. A number like 80 may be one order of 80 or forty orders of 2.

> [!tip] Tip
> Look at the same moment with two row sizes. A wall that appears only with one size may just be many small orders added together.

> [!question] Practice: What does one row cover?
> In the app this gives a new task with new numbers each time.

## Step 5: Setting 3: Trades from

> [!example] In the app: Chart window tab
> The *Show me* button opens the Chart window tab (Chart: Orderbook) and outlines the part described here.
>
> Hide small trades from the list. This changes only the list. Candles, orderbook and totals still count everything.

- **All sizes**: everything. Too fast to read on Bitcoin.
- **$1K to $10K**: removes the smallest trades.
- **$50K to $500K**: only large entries. Entries of $100,000 or more are always highlighted.

A hidden small trade is not unimportant. A big trader can split one order into hundreds of small ones.

## Step 6: The five columns of the orderbook

> [!example] In the app: Chart window tab
> The *Show me* button opens the Chart window tab (Chart: Orderbook) and outlines the part described here.
>
> Read it from the middle: the price, waiting orders beside it, finished trades outside.

| Column | What it counts | Past or present? |
|---|---|---|
| **Sold** | Aggressive selling at that price during this visit | Past |
| **Bids** | Buy orders waiting there now | Present, can vanish |
| **Price** | The **lower edge** of the row | |
| **Asks** | Sell orders waiting there now | Present, can vanish |
| **Bought** | Aggressive buying at that price during this visit | Past |

- Amounts are in **coins**, not dollars.
- The coloured bars compare rows **on the screen right now**. A full bar is the largest visible value. Bars on Bids and Asks share one scale. Sold and Bought share another.
- The **highlighted row** holds the last trade.
- The orderbook stays still until the price nears its edge, then moves to the centre again.

> [!warning] Careful
> Sold and Bought start from the newest trades when you open the screen (up to 1,000) and grow from there. They are not the whole day. After one hour they mean something different than after one minute.

## Step 7: The trade list

Each line is one trade entry: time, price and size in dollars. The newest is on top. Green was bought at the ask, red was sold at the bid. The list shows up to 80 lines. It is hidden when the chart is too narrow.

## Check yourself

**1. You set "Trades from" to $100K. What happens to the delta bars?**

- A. They now count only large trades
- B. Nothing. The setting only filters the list
- C. They disappear

> [!success]- Answer
> **B. Nothing. The setting only filters the list** Candles, delta, orderbook and totals always use every trade received.

**2. An ask row shows 80 coins with rows of 100 ticks. What do you know for sure?**

- A. One trader wants to sell 80 coins at one price
- B. Sell orders inside that $10 zone add up to 80 coins
- C. The price will stop there

> [!success]- Answer
> **B. Sell orders inside that $10 zone add up to 80 coins** A row adds up every order inside it. The number of traders is unknown, and they can cancel.

**3. What does the Bought column count?**

- A. All buying today on all exchanges
- B. Aggressive buying at that price that the app received during this visit
- C. Waiting buy orders

> [!success]- Answer
> **B. Aggressive buying at that price that the app received during this visit** It is finished trades seen in this visit. Waiting buy orders are in the Bids column.

**4. Ten 200-trade candles close within one minute. What does that tell you?**

- A. The market is very active right now
- B. The price is rising
- C. The connection is slow

> [!success]- Answer
> **A. The market is very active right now** Trade candles close after a number of trades, so many closing quickly means high activity. It says nothing about direction.

---

Up: [[Academy Index]] · Previous: [[AC 3.3 Who is trading, and why they do it|Who is trading, and why they do it]] · Next: [[AC 3.5 Reading the orderbook like a professional|Reading the orderbook like a professional]]
