---
tags: [academy, lesson]
lesson: markets
path: required
minutes: 7
source: frontend/src/academy/lessons/p1-1-markets.lesson
---

# 1.1 What you are trading

> **In plain words:** Futures, perpetual futures and the six markets in this app: what they are, who trades them and how they differ.

Up: [[Academy Index]] · Next: [[AC 1.2 Ticks, points and what a move is worth|Ticks, points and what a move is worth]]

| | |
|---|---|
| Path | Phase 1 · Market foundations · required, in order |
| Kind | General trading knowledge |
| Time | about 7 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson 1.1 · about the Chart tab |
| Demonstrations | 2 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

## What you will learn

1. A market is a place where a price is agreed
2. Futures: an agreement about a future price
3. Perpetual futures: crypto contracts that never expire
4. Long and short
5. The six markets side by side
6. Check yourself (3 questions)

## Step 1: A market is a place where a price is agreed

Every price on the chart is the result of trades: somebody bought, somebody sold, and they agreed on a price. A **market** is simply the place where those trades happen, and the **chart** is a record of the prices they agreed on over time.

This app works with two kinds of market:

- **Futures** traded on the CME (the Chicago Mercantile Exchange): ES, NQ, YM and RTY. Each one follows a US stock index.
- **Perpetual futures** traded on Binance: BTC and ETH. They follow the price of Bitcoin and Ether.

You never buy the index or the coin itself in these markets. You trade a **contract** whose value moves with it. That is why a small amount of money can control a large position, and why losses can grow just as fast as gains.

> [!tip] Tip
> Nothing in the Academy is trading advice. The lessons explain how markets and tools work so you can test ideas properly. Most trading ideas lose money after costs, and the app is built to show you that honestly.

## Step 2: Futures: an agreement about a future price

A **futures contract** is an agreement to buy or sell something at a set price on a set date in the future. For ES, the "something" is the S&P 500 index (the 500 largest US companies) multiplied by $50.

People rarely hold a futures contract until that date. They buy and sell it while it is alive, and their profit or loss is the change in its price. If you buy one ES contract at 6,000.00 and sell it at 6,010.00, the price moved 10 points, and 10 points × $50 = **$500** profit (before costs).

| Symbol | Follows | One point is worth |
|---|---|---|
| ES | S&P 500 | $50 |
| NQ | Nasdaq-100 (large technology companies) | $20 |
| YM | Dow Jones Industrial Average (30 companies) | $5 |
| RTY | Russell 2000 (small companies) | $50 |

Each futures contract expires, so the exchange lists a new one every three months. The switch from the old contract to the new one is called a **roll** (lesson [[AC 2.3 Contract rolls and continuous charts|Contract rolls and continuous charts]]).

> [!info] Why futures exist at all
> Futures began as a way for farmers and food companies to lock in prices months ahead: a farmer could sell next autumn's wheat today at a known price. Stock-index futures work the same way for investors. A pension fund that wants to reduce its exposure to US shares for a week can sell ES contracts instead of selling hundreds of individual stocks.
>
> Today most futures volume comes from professional traders, funds and banks who trade them because they are cheap to trade, open almost 24 hours a day, and very liquid (there is almost always someone to trade with).
>
> Only a deposit, called **margin**, is needed to hold a contract: a few percent of its full value. One ES contract at 6,000 controls 6,000 × $50 = $300,000 worth of the index. That leverage is why position sizing (lesson [[AC 4.4 Position sizing|Position sizing]]) matters so much.

## Step 3: Perpetual futures: crypto contracts that never expire

**BTC** and **ETH** in this app are Binance's **perpetual futures** (BTCUSDT and ETHUSDT). They behave like futures, but they never expire, so there are no rolls.

To keep the perpetual's price close to the real coin's price, Binance uses a **funding rate**: every 8 hours, traders on one side pay a small fee to traders on the other side. When the perpetual trades above the coin's price, buyers (longs) pay sellers (shorts), which pulls the price back down. Lesson [[AC E4.1 Funding, open interest, long-short ratios and DVOL|Funding, open interest, long/short ratios and DVOL]] shows how that fee also tells you how crowded each side is.

Crypto differs from CME futures in practical ways:

- It trades **every minute of every day**, including weekends.
- Quantities can be fractions: 0.001 BTC is a valid trade.
- Fees are a **percentage** of the trade's value (about 0.05% each way) rather than a fixed amount per contract.
- Binance publishes **every single trade for free**, which is why the footprint charts in this app work for BTC and ETH.

> [!info] What carries over between crypto and futures
> The methods carry over completely: reading footprints, testing without look-ahead, counting costs honestly, checking results on unseen data. The markets themselves do not. Bitcoin trades 24/7 with a large share of retail traders worldwide; ES is dominated by institutions and has clear daily sessions. A pattern found on BTC is a hypothesis for ES, never a fact, until it has been tested on ES data.

## Step 4: Long and short

You can profit from a rise or a fall:

- Going **long** means buying first and selling later. You gain if the price rises.
- Going **short** means selling first and buying back later. You gain if the price falls.

In futures, shorting is as easy as buying: you simply sell a contract you do not own, and your position is negative. The backtester in this app trades both directions, and the strategy builder has separate stages for long and short entries.

> [!example] On the chart: The latest price
> **In the app:** this step's *Show on the chart* button opens **ES** on **1-hour candles** and marks a line at the latest price, the highest and lowest price on screen, and how far the market moved over the visible data. A card beside the chart reads out the actual numbers.
>
> This is ES, the E-mini S&P 500, on 1-hour candles. The yellow line marks the latest price; the dashed lines show the highest and lowest prices in the data on screen. The card below works out what that range would have meant for one contract.
>
> **Without the Academy:** Chart tab → Chart: Candles → Symbol ES → timeframe 1h.

## Step 5: The six markets side by side

| | ES, NQ, YM, RTY | BTC, ETH |
|---|---|---|
| Exchange | CME (Chicago) | Binance |
| Trading hours | Sunday evening to Friday, with a daily break | Always open |
| Expiry | Every three months (rolls) | Never (funding instead) |
| Size | Whole contracts | Fractions of a coin |
| Fees | Fixed dollars per contract | Percentage of value |
| Every trade available free | No (paid data) | Yes |

> [!example] On the chart: The latest price
> **In the app:** this step's *Show on the chart* button opens **BTC** on **1-hour candles** and marks a line at the latest price, the highest and lowest price on screen, and how far the market moved over the visible data. A card beside the chart reads out the actual numbers.
>
> Now the same view for Bitcoin. Notice that the chart has no gaps: crypto never closes. Compare the size of the moves in percent with ES.
>
> **Without the Academy:** Chart tab → Chart: Candles → Symbol BTC → timeframe 1h.

## Check yourself

**1. You buy one ES contract at 6,000.00 and sell it at 6,004.00. What is the profit before costs?**

- A. $4
- B. $50
- C. $200
- D. $4,000

> [!success]- Answer
> **C. $200** The price moved 4 points and one ES point is worth $50: 4 × $50 = $200.

**2. Which statement about BTC in this app is true?**

- A. It expires every three months like ES
- B. It is a perpetual future that never expires; a funding rate keeps it near the coin's price
- C. It only trades during US market hours

> [!success]- Answer
> **B. It is a perpetual future that never expires; a funding rate keeps it near the coin's price** Binance's BTCUSDT perpetual never expires. Instead of rolls, it has a funding payment every 8 hours that keeps its price close to Bitcoin's.

**3. What does going short mean?**

- A. Holding a position for a short time
- B. Selling first and buying back later, gaining if the price falls
- C. Trading a smaller contract

> [!success]- Answer
> **B. Selling first and buying back later, gaining if the price falls** A short position profits from a falling price. In futures you can sell a contract you do not own, and buy it back later.

---

Up: [[Academy Index]] · Next: [[AC 1.2 Ticks, points and what a move is worth|Ticks, points and what a move is worth]]
