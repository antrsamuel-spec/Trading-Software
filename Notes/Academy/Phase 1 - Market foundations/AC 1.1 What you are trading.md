---
tags: [academy, lesson]
lesson: markets
path: required
minutes: 7
source: frontend/src/academy/lessons/p1-1-markets.lesson
---

# 1.1 What you are trading

> **In plain words:** Perpetual futures on Binance: what they are, how they relate to classic futures and to the coins themselves, and which markets this app covers.

Up: [[Academy Index]] · Next: [[AC 1.2 Ticks, points and what a move is worth|Ticks, points and what a move is worth]]

| | |
|---|---|
| Path | Phase 1 · Market foundations · required, in order |
| Kind | General trading knowledge |
| Time | about 7 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson 1.1 · about the Chart window tab |
| Demonstrations | 2 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

## What you will learn

1. A market is a place where a price is agreed
2. Futures: an agreement about a future price
3. Perpetual futures: contracts that never expire
4. Long and short
5. Choosing a market
6. Check yourself (3 questions)

## Step 1: A market is a place where a price is agreed

Every price on the chart is the result of trades: somebody bought, somebody sold, and they agreed on a price. A **market** is simply the place where those trades happen, and the **chart** is a record of the prices they agreed on over time.

This app works with **perpetual futures on Binance**: more than 750 markets. About 500 follow coins, from Bitcoin and Ether to small, very volatile tokens. The other 260 follow shares such as Nvidia and Tesla, funds such as the one on the S&P 500, gold, silver, oil, gas and four currencies. You pick one with the ticker search in the toolbar.

You never buy the coin itself in these markets. You trade a **contract** whose value moves with it. That is why a small amount of money can control a large position, and why losses can grow just as fast as gains.

> [!tip] Tip
> Nothing in the Academy is trading advice. The lessons explain how markets and tools work so you can test ideas properly. Most trading ideas lose money after costs, and the app is built to show you that honestly.

## Step 2: Futures: an agreement about a future price

A classic **futures contract** is an agreement to buy or sell something at a set price on a set date in the future. Stock-index futures such as the E-mini S&P 500 (ES) on the CME in Chicago are among the most traded contracts in the world. Each one expires, so traders regularly switch to the next contract (lesson [[AC 2.3 Perpetuals versus expiring futures|Perpetuals versus expiring futures]]).

People rarely hold a futures contract to its end. They buy and sell it while it is alive, and their profit or loss is the change in its price.

> [!info] Why futures exist at all
> Futures began as a way for farmers and food companies to lock in prices months ahead. Index futures do the same for investors: a fund can reduce its stock exposure for a week by selling futures instead of hundreds of shares.
>
> Only a deposit, called **margin**, is needed to hold a contract: a fraction of its full value. That leverage is why position sizing (lesson [[AC 4.4 Position sizing|Position sizing]]) matters so much.
>
> The app does not show the shares, the futures or the options themselves, only Binance's contracts that follow their price. That difference matters above all at night and on weekends: [[AC E4.1 A contract that never closes on a market that does|A contract that never closes on a market that does]]. The methods it teaches (reading order flow, testing without look-ahead, counting costs) apply everywhere in the same way.

## Step 3: Perpetual futures: contracts that never expire

Binance's **perpetual futures** (for example BTCUSDT for Bitcoin) behave like futures, but they never expire, so there are no rolls. Each is priced in USDT, a dollar-linked stablecoin, so profits and losses are in dollars.

To keep the perpetual's price close to the coin's price, Binance uses a **funding rate**: every 8 hours, traders on one side pay a small fee to traders on the other side. When the perpetual trades above the coin's price, buyers (longs) pay sellers (shorts), which pulls the price back down. Lesson [[AC 5.8 Positioning - funding, open interest, ratios and DVOL|Positioning: funding, open interest, ratios and DVOL]] shows how that fee also tells you how crowded each side is.

What makes crypto perpetuals different from classic futures:

- They trade **every minute of every day**, including weekends.
- Quantities can be fractions: 0.001 BTC is a valid trade.
- Fees are a **percentage** of the trade's value (about 0.05% each way).
- Binance publishes **every single trade for free**, which is why the footprint charts in this app work for every market.

## Step 4: Long and short

You can profit from a rise or a fall:

- Going **long** means buying first and selling later. You gain if the price rises.
- Going **short** means selling first and buying back later. You gain if the price falls.

On a perpetual, shorting is as easy as buying. The backtester trades both directions, and the strategy builder has separate stages for long and short entries.

> [!example] On the chart: The latest price
> **In the app:** this step's *Show on the chart* button opens **BTC** on **1-hour candles** and marks a line at the latest price, the highest and lowest price on screen, and how far the market moved over the visible data. A card beside the chart reads out the actual numbers.
>
> This is Bitcoin's perpetual on 1-hour candles. The purple line marks the latest price; the dashed lines show the highest and lowest prices in the data on screen. The card works out what that range would have meant for one coin.
>
> **Without the Academy:** Chart tab → Chart: Candles → Symbol BTC → timeframe 1h.

## Step 5: Choosing a market

Type a ticker or a name into the **Symbol** box: "sol" finds Solana, "pepe" finds 1000PEPE (Binance lists some cheap coins in units of 1,000), and "ai" lists coins in Binance's AI category. Under the matches, the box suggests **related** coins from the same categories (Layer-1, DeFi, Meme and others).

| | Bitcoin, Ether | Other coins |
|---|---|---|
| Liquidity | Very deep | From deep to very thin |
| Typical moves | Large | Often much larger |
| Gamma levels and DVOL | Yes (Deribit options) | No options data |
| Footprints, positioning data | Yes | Yes |

> [!example] On the chart: The latest price
> **In the app:** this step's *Show on the chart* button opens **ETH** on **1-hour candles** and marks a line at the latest price, the highest and lowest price on screen, and how far the market moved over the visible data. A card beside the chart reads out the actual numbers.
>
> Now the same view for Ether. Compare the size of the moves in percent with Bitcoin, then try a small coin from the ticker search.
>
> **Without the Academy:** Chart tab → Chart: Candles → Symbol ETH → timeframe 1h.

## Check yourself

**1. What does a perpetual future have that a classic futures contract does not?**

- A. An expiry date every three months
- B. No expiry; a funding payment every 8 hours keeps its price near the coin's price
- C. A fixed dollar value per point for every market

> [!success]- Answer
> **B. No expiry; a funding payment every 8 hours keeps its price near the coin's price** Perpetuals never expire, so there are no rolls. Instead, longs and shorts pay each other a funding fee that pulls the contract towards the coin's price.

**2. You hold 0.5 BTC on the perpetual and Bitcoin rises by $400. What is the profit before costs?**

- A. $400
- B. $200
- C. $800

> [!success]- Answer
> **B. $200** One coin gains $1 per $1 move; half a coin gains half: 0.5 × $400 = $200.

**3. What does going short mean?**

- A. Holding a position for a short time
- B. Selling first and buying back later, gaining if the price falls
- C. Trading a smaller contract

> [!success]- Answer
> **B. Selling first and buying back later, gaining if the price falls** A short position profits from a falling price. On a perpetual you can sell without owning the coin and buy back later.

---

Up: [[Academy Index]] · Next: [[AC 1.2 Ticks, points and what a move is worth|Ticks, points and what a move is worth]]
