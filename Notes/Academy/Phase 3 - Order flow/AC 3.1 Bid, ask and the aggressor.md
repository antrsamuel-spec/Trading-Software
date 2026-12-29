---
tags: [academy, lesson]
lesson: aggressor
path: required
minutes: 7
source: frontend/src/academy/lessons/p3-01-aggressor.lesson
---

# 3.1 Bid, ask and the aggressor

> **In plain words:** Every trade has a patient side and an impatient side. Knowing which side was in a hurry is the foundation of order flow.

Up: [[Academy Index]] · Previous: [[AC 2.13 Finding markets with a screener|Finding markets with a screener]] · Next: [[AC 3.2 What happens inside the order book|What happens inside the order book]]

| | |
|---|---|
| Path | Phase 3 · Order flow · required, in order |
| Kind | General trading knowledge |
| Time | about 7 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson 3.1 · about the Chart window tab |
| Demonstrations | 0 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

> [!abstract]- Words used here
> - **Absorption**: Waiting orders take in heavy aggressive trading, and the price does not move on.
> - **Delta**: Coins bought aggressively minus coins sold aggressively.
> - **Footprint**: A candle that shows what was bought and sold at each price.
> - **Imbalance**: One side is much bigger than the other. In a footprint: at least 3 times.
> - **Perpetual**: A futures contract that never ends.
> - **Tick**: The smallest step a price can move.

## What you will learn

1. The order book
2. A trade needs someone in a hurry
3. Why the aggressor matters
4. How the data knows who was aggressive
5. Check yourself (3 questions)

## Step 1: The order book

At any moment, a market has two queues of waiting orders:

- **Bids**: orders to **buy** at a stated price or lower. The highest one is the **best bid**.
- **Asks** (or offers): orders to **sell** at a stated price or higher. The lowest one is the **best ask**.

Together these queues are the **order book**. The gap between the best bid and the best ask is the **spread**; in busy markets like Bitcoin's perpetual it is usually just one tick.

![[fig-orderbook.svg]]
*Figure: Waiting buy orders on the left, waiting sell orders on the right. A market buy order takes what is offered at the best ask.*

Orders that wait in the book are **limit orders**: "buy at 100.20 or less". They add liquidity and are patient.

## Step 2: A trade needs someone in a hurry

Nothing trades while everybody waits. A trade happens when an order arrives that accepts a price already in the book. That incoming order is the **aggressor**:

- An aggressive **buyer** pays the best ask. Traders say they **lifted the ask** (or lifted the offer).
- An aggressive **seller** accepts the best bid. They **hit the bid**.

The aggressor usually sends a **market order** ("trade now at the best available price") or a limit order priced to cross the spread. Either way, they pay the spread for speed. The waiting side gets a slightly better price for their patience.

> [!tip] Tip
> "Buy volume" and "sell volume" in order flow always mean **aggressive** buying and selling. Every trade has both a buyer and a seller; what differs is who crossed the spread.

## Step 3: Why the aggressor matters

Prices move when aggressive orders consume the waiting orders at one price and have to move on to the next:

- If aggressive buyers keep lifting the ask and the sellers waiting at that price run out, the next trade happens one tick higher. The price rises.
- If aggressive sellers keep hitting bids until a price level is empty, the price falls.

So the aggressor is the side **pushing**. The waiting side **absorbs** the push. Watching which side is aggressive, how hard, and at which prices, is called **order flow**.

> [!info] Absorption: when pushing does not move the price
> Sometimes aggressive buyers trade a lot at the ask and the price does **not** rise. That means new sell orders kept arriving as fast as the old ones traded. It may be one large seller or many smaller ones; you cannot see which. This is called **absorption**: the waiting side soaked up the aggression.
>
> Absorption is visible in a footprint as heavy ask volume at the top of a bar that fails to go higher. Many order-flow traders watch for it at important prices. Like every pattern, it needs testing before you trust it: in this app, strategies can use the order-flow columns (buy volume, sell volume, delta, imbalances) to check such ideas over many days.

## Step 4: How the data knows who was aggressive

For a trade to be classified, the record must say which side arrived. Binance publishes this for every trade: a flag that says whether the buyer was the "maker" (waiting) or the "taker" (aggressive). That is why past-day footprints here are exact: each trade's aggressor is recorded by the exchange itself, not guessed.

For classic exchange futures the same information exists, but in paid data feeds; free sources often give candles only. Binance's free trade data is why footprints work here for every coin.

| Term | Meaning |
|---|---|
| Bid | Highest price someone is waiting to buy at |
| Ask | Lowest price someone is waiting to sell at |
| Spread | Ask minus bid |
| Maker | The waiting side of a trade (limit order in the book) |
| Taker / aggressor | The side that arrived and crossed the spread |
| Lift the ask | An aggressive buy |
| Hit the bid | An aggressive sell |

> [!question] Practice: What will a market order really cost?
> In the app this gives a new task with new numbers each time.

## Check yourself

**1. The best bid is 100.20 and the best ask is 100.25. A market buy order for 2 arrives. At what price does it trade, and how is it counted?**

- A. 100.20, as sell volume
- B. 100.25, as aggressive buy (ask) volume
- C. 100.225, as neutral volume

> [!success]- Answer
> **B. 100.25, as aggressive buy (ask) volume** A market buy takes the cheapest offer, at the ask (100.25). The buyer crossed the spread, so it counts as aggressive buying.

**2. Aggressive buyers trade heavily at the ask, but the price does not rise. What is the usual explanation?**

- A. The data is wrong
- B. Sellers, one or many, kept adding orders and absorbed the buying
- C. The market was closed

> [!success]- Answer
> **B. Sellers, one or many, kept adding orders and absorbed the buying** Absorption: the waiting side had enough size to take all the aggression without the price moving.

**3. How does the app know which side was aggressive?**

- A. Binance records for every trade which side was the aggressor
- B. Because crypto has no spread
- C. Because the app estimates it from candles

> [!success]- Answer
> **A. Binance records for every trade which side was the aggressor** Each Binance trade carries a flag saying whether the buyer was the maker or the taker, so nothing has to be guessed.

---

Up: [[Academy Index]] · Previous: [[AC 2.13 Finding markets with a screener|Finding markets with a screener]] · Next: [[AC 3.2 What happens inside the order book|What happens inside the order book]]
