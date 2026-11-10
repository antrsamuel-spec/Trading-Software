---
tags: [plain-english]
---

# Order flow and footprints

Up: [[Plain English Index]] · Previous: [[PE-13 Where everything is saved]] · Next: [[PE-15 Crypto versus futures]]

## Every trade has an aggressor

A trade happens when two orders meet. One was **waiting** in the order book (a limit order); the other **arrived and took it** (usually a market order). The one that arrived is the **aggressor**.

- An aggressive **buyer** pays the seller's asking price: they "lifted the ask".
- An aggressive **seller** accepts the buyer's bid: they "hit the bid".

Watching who is being aggressive, and where, is called **order flow**.

## What a footprint shows

A normal candle only tells you the open, high, low and close. A **footprint** opens the candle up. For every price step inside the bar it shows two numbers:

- **Bid** (red): how much aggressive sellers sold there.
- **Ask** (green): how much aggressive buyers bought there.

Cells are tinted green where buyers dominated and red where sellers did. Stronger colour means more volume.

## The summary numbers

| Name | Meaning |
|---|---|
| **Delta** | Ask minus bid: positive when aggressive buying won the bar. |
| **Cumulative delta** | Each bar's delta added up through the day; it restarts at midnight UTC. |
| **POC (point of control)** | The price step with the most volume in a bar, outlined in yellow. |

## How you know it's right

The program built Bitcoin's and Ethereum's footprints for a whole day from millions of individual trades. It then compared the totals with Binance's own records of every 5-minute bar: total volume, aggressive-buy volume, number of trades, and the open, high, low and close prices. **All 288 bars matched exactly**, for both coins.

## Past days versus live

- **Past day:** built from Binance's complete record of every single trade. Exact, and loads in seconds.
- **Live (last 5 to 30 minutes):** comes from a quicker free feed that groups some trades together. A few trades can land in the neighbouring bar, so these bars are marked ≈.

## For futures (ES)

The Footprint tab says "Trade data not configured". That data exists but costs money; see [[PE-15 Crypto versus futures]].
