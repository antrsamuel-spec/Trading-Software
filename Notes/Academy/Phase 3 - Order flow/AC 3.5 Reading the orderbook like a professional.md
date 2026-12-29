---
tags: [academy, lesson]
lesson: dom-reading
path: required
minutes: 12
source: frontend/src/academy/lessons/p3-05-dom-reading.lesson
---

# 3.5 Reading the orderbook like a professional

> **In plain words:** Seven situations on the orderbook, every explanation for each, and how to tell them apart.

Up: [[Academy Index]] · Previous: [[AC 3.4 The orderbook (DOM) - every button and number|The orderbook (DOM): every button and number]] · Next: [[AC 3.6 The heatmap and the Orderbook profile - every button and colour|The heatmap and the Orderbook profile: every button and colour]]

| | |
|---|---|
| Path | Phase 3 · Order flow · required, in order |
| Kind | General trading knowledge |
| Time | about 12 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson 3.5 · about the Chart window tab |
| Demonstrations | 0 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC 3.4 The orderbook (DOM) - every button and number|The orderbook (DOM): every button and number]] and [[AC 3.3 Who is trading, and why they do it|Who is trading, and why they do it]]

> [!abstract]- Words used here
> - **Aggressive**: Trading right now at a price that is already waiting.
> - **Ask**: A waiting order to sell.
> - **Bid**: A waiting order to buy.
> - **Edge**: A reason why your trades should earn money on average, after costs.
> - **Imbalance**: One side is much bigger than the other. In a footprint: at least 3 times.
> - **Market maker**: A trader who keeps both buy and sell orders waiting and earns the gap between them.
> - **Spread**: The gap between the highest bid and the lowest ask.
> - **Stop-loss**: An order that closes a losing trade at a set price.

## What you will learn

1. A fixed order for your eyes
2. Situation 1: absorption
3. Situation 2: a level that refills
4. Situation 3: an order that disappears
5. Situation 4: stacking and thinning
6. Situation 5: a sweep
7. Situation 6: nobody home
8. Situation 7: one side much heavier
9. Questions to ask before acting
10. Check yourself (4 questions)

## Step 1: A fixed order for your eyes

An orderbook changes many times a second. Reading it in a fixed order keeps you calm:

1. **Is it live?** Check the status line.
2. **Spread.** Is it normal or wide?
3. **Speed.** Are trades per second higher than usual?
4. **Last minute.** Who was more aggressive, and by how much?
5. **Large waiting orders.** Where are they, and do they stay?
6. **Result.** Did the aggressive side actually move the price?

Step 6 matters most. **Effort without result** is the most interesting thing an orderbook can show.

## Step 2: Situation 1: absorption

**You see:** lots of selling at one price. The Sold column keeps growing, but the price does not fall.

**What happens:** someone keeps buying everything offered there.

**It could mean:** a large buyer is collecting. **It could also mean:** a market maker is serving the flow and will step away soon.

**How to tell:** watch what happens when the selling slows down. If the price rises, the buyer was strong. If the bids vanish and the price drops, the level was not defended.

## Step 3: Situation 2: a level that refills

**You see:** a bid shows 5 coins. 20 coins are sold into it, and it still shows 5.

**What happens:** new buy orders keep arriving. It may be an iceberg, or several traders.

**How to measure it:** compare the Sold column with what was visible. Start 5, minus 20 traded, and still 5 left: at least 20 coins were added.

> [!question] Practice: How much was added to the level?
> In the app this gives a new task with new numbers each time.

## Step 4: Situation 3: an order that disappears

**You see:** a very large order waits some distance away. As the price comes near, it vanishes without trades.

**What happens:** it was cancelled. People call this **pulling**. Putting up orders you do not intend to trade, to mislead others, is **spoofing**, and it is illegal in many markets.

**It could also mean:** a normal market maker managing risk. You cannot see anyone's intent.

**What to learn:** distant large orders are weak evidence. Orders that **stay when the price touches them** are better evidence.

## Step 5: Situation 4: stacking and thinning

- **Stacking**: more and more bids appear below the price. Buyers look patient and willing.
- **Thinning**: asks above the price get smaller. Little stands in the way.

Both together often come with an upward drift. Both can also reverse within a second, because adding and cancelling orders is free.

## Step 6: Situation 5: a sweep

**You see:** one burst of trades takes several prices in an instant. The price jumps.

**Two very different follow-ups:**

- The gap **refills** quickly with orders on the old side: the sweep met resistance.
- New orders appear **behind** the move, following it: the market accepts the new price.

## Step 7: Situation 6: nobody home

**You see:** both sides get thin and the spread widens. This is common just before big announcements ([[AC 4.9 The event calendar|The event calendar]]).

**What it means:** even a small order can move the price a lot. Stops can be filled far from their price. Staying out is a valid choice.

## Step 8: Situation 7: one side much heavier

You can put a number on it. Add up the bids and the asks in the rows closest to the price:

**Imbalance = (bids − asks) ÷ (bids + asks)**

| Bids | Asks | Imbalance | Reads as |
|---|---|---|---|
| 30 | 10 | +0.50 | Much more waiting to buy |
| 20 | 20 | 0.00 | Balanced |
| 5 | 45 | −0.80 | Much more waiting to sell |

> [!question] Practice: Which side of the book is heavier?
> In the app this gives a new task with new numbers each time.

Very close to the price, heavier bids have often gone together with a slightly higher chance that the next small step is up. Far away, a heavy side can just as well **attract** the price.

> [!info] Why a wall can pull the price towards it
> A trader who wants to sell 300 coins needs buyers. A place with 300 coins of waiting bids is where the order can be filled without pushing the price far. So large resting orders can act like a wall or like a magnet. That is why "big bid = support" is not a rule.

## Step 9: Questions to ask before acting

- What exactly would prove me wrong, and at what price?
- Is the expected move several times larger than the cost ([[AC 6.1 Where an edge can come from|Where an edge can come from]])?
- Have I written down what I expect **before** it happens?
- How often did this situation fail in my notes?

> [!warning] Careful
> The orderbook is the easiest tool to fool yourself with, because it always shows something. This app keeps no history of it, so it cannot be backtested here. Use your own written notes ([[AC 7.7 Your practice plan - from watching to proof|Your practice plan: from watching to proof]]) and treat your reading as a guess until the numbers support it.

## Check yourself

**1. Heavy selling at a price, the Sold column grows, the price does not fall. What is this called?**

- A. A sweep
- B. Absorption
- C. Thinning

> [!success]- Answer
> **B. Absorption** Someone buys everything offered there. Whether it holds is decided later.

**2. A bid shows 5 coins all the time, but 20 coins were sold there. What is the least that was added?**

- A. 5 coins
- B. 15 coins
- C. 20 coins

> [!success]- Answer
> **C. 20 coins** 5 at the start, minus 20 traded, plus what was added, must give the 5 that are left. So 20 were added.

**3. Which is better evidence that a level matters?**

- A. A huge order far away from the price
- B. An order that stays and trades when the price reaches it
- C. An order that appears just after a move

> [!success]- Answer
> **B. An order that stays and trades when the price reaches it** Orders far away are free to place and cancel. Trading at the price costs real money.

**4. Bids add up to 30 and asks to 10. What is the imbalance?**

- A. +3.0
- B. +0.50
- C. −0.50

> [!success]- Answer
> **B. +0.50** (30 − 10) ÷ (30 + 10) = 20 ÷ 40 = +0.50.

---

Up: [[Academy Index]] · Previous: [[AC 3.4 The orderbook (DOM) - every button and number|The orderbook (DOM): every button and number]] · Next: [[AC 3.6 The heatmap and the Orderbook profile - every button and colour|The heatmap and the Orderbook profile: every button and colour]]
