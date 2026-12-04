---
tags: [academy, lesson]
lesson: participants
path: required
minutes: 11
source: frontend/src/academy/lessons/p3-03-participants.lesson
---

# 3.3 Who is trading, and why they do it

> **In plain words:** The main kinds of traders, what forces them to act, and the trail each one leaves.

Up: [[Academy Index]] · Previous: [[AC 3.2 What happens inside the order book|What happens inside the order book]] · Next: [[AC 3.4 The order ladder (DOM) - every button and number|The order ladder (DOM): every button and number]]

| | |
|---|---|
| Path | Phase 3 · Order flow · required, in order |
| Kind | General trading knowledge |
| Time | about 11 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson 3.3 · about the Chart tab |
| Demonstrations | 0 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC 3.1 Bid, ask and the aggressor|Bid, ask and the aggressor]] and [[AC 3.2 What happens inside the order book|What happens inside the order book]]

> [!abstract]- Words used here
> - **Aggressive**: Trading right now at a price that is already waiting.
> - **Ask**: A waiting order to sell.
> - **Bid**: A waiting order to buy.
> - **Delta**: Coins bought aggressively minus coins sold aggressively.
> - **Leverage**: Position size divided by the deposit for it.
> - **Edge**: A reason why your trades should earn money on average, after costs.
> - **Footprint**: A candle that shows what was bought and sold at each price.
> - **Funding**: A regular payment between buyers and sellers of a perpetual future.
> - **Open interest**: How many contracts are open right now.
> - **Slippage**: The difference between the price you wanted and the price you got.
> - **Stop-loss**: An order that closes a losing trade at a set price.

## What you will learn

1. Nobody trades just to please you
2. Market makers: paid to wait
3. Large orders: hidden by splitting
4. Forced traders: liquidation
5. A liquidation cascade, step by step
6. Stops do the same on a small scale
7. Put it to use: three questions
8. Check yourself (4 questions)

## Step 1: Nobody trades just to please you

Every trade has another side. Ask what **that** trader wants. Many are not guessing direction at all.

| Trader | Wants | Usually trades |
|---|---|---|
| Market maker | To earn the gap between bid and ask, many times | With waiting orders |
| Fund or company | To buy or sell a large amount at a fair price | Both, in small pieces over hours |
| Hedger | To cancel out a risk held elsewhere | When needed, whatever the price |
| Arbitrage trader | To profit when two markets disagree | Fast, on both markets |
| Directional trader | To profit from a rise or fall | Both |
| Forced trader | Nothing. The exchange closes the position | Aggressively, at any price |

## Step 2: Market makers: paid to wait

A market maker keeps buy and sell orders waiting on both sides. A small example:

1. Buys 1 coin at $100.00 from an impatient seller.
2. Sells it at $100.02 to an impatient buyer.
3. Earns $0.02, before fees.

Their danger is a trader who knows more than they do. If the price drops right after step 1, they hold a coin nobody wants.

So they protect themselves:

- They **move** their orders when the price moves. That looks like a wall that keeps its distance.
- They **widen** the gap when things get wild.
- They **pull** everything before big news.

A vanishing order is therefore usually self-protection. It is rarely a message to you.

## Step 3: Large orders: hidden by splitting

A fund that wants 2,000 coins cannot take them all at once. The book would run empty and the price would jump.

A program sends small pieces for hours instead. Two common methods:

- **Steady in time**: the same amount each minute.
- **In step with volume**: for example 5 % of whatever trades.

The trail: one-sided trading that keeps going, often through small pullbacks. This is one reason why aggressive buying tends to come in **stretches**.

> [!warning] Careful
> You never see who it is. The same trail appears by chance too. Treat it as a guess and test it.

## Step 4: Forced traders: liquidation

With **leverage** you hold a position larger than your deposit. If losses eat most of the deposit, the exchange takes over and closes the position. That is a **liquidation**.

A rough sum, leaving out fees and the exchange's safety margin:

| Leverage | Deposit for $10,000 | The price move that uses it up |
|---|---|---|
| 5 times | $2,000 | 20 % |
| 10 times | $1,000 | 10 % |
| 20 times | $500 | 5 % |
| 50 times | $200 | 2 % |

In reality liquidation comes **earlier**, because the exchange keeps a safety margin.

> [!warning] Careful
> At 50 times, a normal hour on a small coin can end the trade. Leverage does not improve an idea. It only shrinks the move you can survive.

## Step 5: A liquidation cascade, step by step

1. Many traders are long with high leverage. Funding and open interest are high.
2. The price falls a little. The first longs are closed. Closing a long means **selling**.
3. That selling pushes the price lower.
4. The next longs are closed. They sell too.
5. The waiting buyers step back, because they see what is coming.
6. The chain ends when there is nobody left to close, or a large buyer takes everything.

What you would see:

| Tool | During the cascade |
|---|---|
| Ladder | Bids thin out, Sold grows at price after price |
| Trade list | Very fast, almost all red |
| Footprint | Strongly negative delta, sell stacks |
| Open interest | Drops, because positions are closed |

**Falling price and falling open interest** is the key pair. New shorts would push open interest **up**.

> [!info] Why prices often spring back, and why that is not free money
> Forced sellers sell because they must. Once they are gone, the price can recover quickly. That sounds like an easy trade.
>
> The problem is timing. In the middle of it, step 3 and step 6 look the same. The recovery is also fast, the gap between bid and ask is wide, and your order fills badly. Test it with honest slippage before you believe it.

## Step 6: Stops do the same on a small scale

Many traders put stops just below an obvious low. When the price gets there, all of them become market sell orders at once.

If somebody wants to buy a lot, this is a place where many sellers appear. So the price may dip below the low, fill the large buyer and come back. People call this a **stop run**.

It is tempting to see a plan behind it. Often there is none: orders simply gather at obvious places.

## Step 7: Put it to use: three questions

For every unusual move, answer these before anything else:

1. **Who had to trade?** Forced, hedging, or free to choose?
2. **Are they finished?** Forced selling ends. A fund may go on all day.
3. **Who is on the other side, and why?**

If you cannot answer them, you have a picture but no reason. A reason is the first of the three parts of an edge ([[AC 6.1 Where an edge can come from|Where an edge can come from]]).

> [!question] Practice: How much was added to the level?
> In the app this gives a new task with new numbers each time.

## Check yourself

**1. Price falls fast and open interest falls too. What fits best?**

- A. Many new short positions
- B. Many long positions being closed, some by force
- C. Nobody is trading

> [!success]- Answer
> **B. Many long positions being closed, some by force** New shorts would raise open interest. Falling open interest means positions are being closed.

**2. A wall keeps $50 below the price all day. Who is most likely behind it?**

- A. A market maker's program that protects itself
- B. A fund that wants to buy there
- C. A trader about to be liquidated

> [!success]- Answer
> **A. A market maker's program that protects itself** It never lets the price reach it. It is there to keep a distance.

**3. About what move uses up the deposit at 20 times leverage, before fees and safety margin?**

- A. 20 %
- B. 5 %
- C. 1 %

> [!success]- Answer
> **B. 5 %** 1 ÷ 20 = 5 %. In reality liquidation comes a bit earlier.

**4. Why do large traders split their orders?**

- A. To pay no fees
- B. One large market order would empty the book and worsen their own price
- C. Because exchanges forbid large orders

> [!success]- Answer
> **B. One large market order would empty the book and worsen their own price** Small pieces give the book time to fill up again.

---

Up: [[Academy Index]] · Previous: [[AC 3.2 What happens inside the order book|What happens inside the order book]] · Next: [[AC 3.4 The order ladder (DOM) - every button and number|The order ladder (DOM): every button and number]]
