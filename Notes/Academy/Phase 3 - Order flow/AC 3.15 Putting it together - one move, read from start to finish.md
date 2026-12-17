---
tags: [academy, lesson]
lesson: orderflow-session
path: required
minutes: 14
source: frontend/src/academy/lessons/p3-15-orderflow-session.lesson
---

# 3.15 Putting it together: one move, read from start to finish

> **In plain words:** A complete worked example with numbers: what each tool shows, what you can conclude, and what you cannot.

Up: [[Academy Index]] · Previous: [[AC 3.14 The trade list - speed, size and rhythm|The trade list: speed, size and rhythm]] · Next: [[AC 4.1 Orders and how the backtester fills them|Orders and how the backtester fills them]]

| | |
|---|---|
| Path | Phase 3 · Order flow · required, in order |
| Kind | General trading knowledge |
| Time | about 14 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson 3.15 · about the Chart tab |
| Demonstrations | 0 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC 3.3 Who is trading, and why they do it|Who is trading, and why they do it]], [[AC 3.5 Reading the orderbook like a professional|Reading the orderbook like a professional]], [[AC 3.7 Reading the heatmap - what orders really did|Reading the heatmap: what orders really did]], [[AC 3.13 Footprint patterns, and how to test each one|Footprint patterns, and how to test each one]] and [[AC 3.14 The trade list - speed, size and rhythm|The trade list: speed, size and rhythm]]

> [!abstract]- Words used here
> - **Absorption**: Waiting orders take in heavy aggressive trading, and the price does not move on.
> - **Ask**: A waiting order to sell.
> - **Bid**: A waiting order to buy.
> - **Delta**: Coins bought aggressively minus coins sold aggressively.
> - **Footprint**: A candle that shows what was bought and sold at each price.
> - **Funding**: A regular payment between buyers and sellers of a perpetual future.
> - **Imbalance**: One side is much bigger than the other. In a footprint: at least 3 times.
> - **Open interest**: How many contracts are open right now.
> - **Stop-loss**: An order that closes a losing trade at a set price.

## What you will learn

1. The rules of reading
2. 14:00, before anything happens
3. 14:20, the fall
4. 14:24, the price reaches the large bid
5. 14:25, the candle closes
6. From a picture to an exact idea
7. What you may and may not say afterwards
8. Your turn
9. Check yourself (4 questions)

## Step 1: The rules of reading

Each tool answers one question only:

1. **Heatmap:** where are large orders, and do they stay?
2. **Orderbook:** what is waiting and trading right now?
3. **Trade list:** how fast, how big, which side?
4. **Footprint:** what did the finished candle contain?
5. **Positions:** who is trapped or crowded?

Two rules keep you honest:

- Separate **what I see** from **what I think it means**.
- Always name a **second explanation**.

The example below is **invented** so that the numbers are easy to follow. Costs are the app's standard 0.10 % in and out.

## Step 2: 14:00, before anything happens

| Fact | Number |
|---|---|
| Price | $60,000 |
| Normal trades per second at this hour | 40 |
| Open interest | Well above its recent normal |
| Funding | High, so longs pay |
| Large bid on the heatmap | $6 million at $59,700, there for two hours |
| Big news planned | None until tomorrow |

**What I see:** many open positions, longs paying, one large bid 0.5 % below.

**What I think:** if the price falls, many longs may be forced out.

**Second explanation:** the market is rising and everyone is simply long. High funding can last for weeks.

**Decision:** nothing. This is a situation. It is not yet a signal.

## Step 3: 14:20, the fall

The price drops to $59,760. The list runs at 180 trades per second, mostly red. Open interest falls by 2 %.

The 5-minute footprint: 900 coins sold, 500 bought.

- Delta: 500 − 900 = **−400**
- As a share of volume: −400 ÷ 1,400 = **−29 %**

**What I see:** fast, one-sided selling while positions are closed.

**What I think:** longs are being forced out ([[AC 3.3 Who is trading, and why they do it|Who is trading, and why they do it]]).

**Second explanation:** longs are closing by choice, because they know something.

**The mistake to avoid:** selling now. You would be last in line, behind everybody who was faster.

## Step 4: 14:24, the price reaches the large bid

Just before the touch, 100 coins wait at $59,700 (about $6 million). You watch the orderbook for two minutes:

| | Coins |
|---|---|
| Waiting at the start | 100 |
| Sold there in two minutes | 240 |
| Waiting at the end | 70 |

How much was added? 70 − 100 + 240 = **at least 210 coins**.

Somebody keeps buying. On the heatmap the line stays bright, with red circles on it. This is the ending called **Held** ([[AC 3.7 Reading the heatmap - what orders really did|Reading the heatmap: what orders really did]]).

> [!question] Practice: How much was added to the level?
> In the app this gives a new task with new numbers each time.

## Step 5: 14:25, the candle closes

Its lowest rows show 310 sold and 60 bought. The candle closes $45 **above** that area.

**Effort:** very strong selling at the low. **Result:** no new low. This is absorption ([[AC 3.13 Footprint patterns, and how to test each one|Footprint patterns, and how to test each one]]).

Now the three questions:

1. **Who had to trade?** Probably forced longs. Open interest dropped.
2. **Are they finished?** The speed falls from 180 to 70 trades per second. Maybe.
3. **Who is on the other side?** A patient buyer. Unknown who, and unknown how much is left.

## Step 6: From a picture to an exact idea

"It looks like it will bounce" cannot be tested. This can:

> **If** open interest fell by at least 1.5 % within 15 minutes, **and** a 5-minute candle's delta is below −20 % of volume, **and** it closes in the upper half, **then** the next 60 minutes return more than usual.

Check it against the cost before you test it:

| | Number |
|---|---|
| Price | $59,745 |
| Cost in and out (0.10 %) | about $60 |
| Move needed to break even | about $60 |
| Idea is wrong below | $59,690, so $55 away |

With a stop $55 away, a losing trade costs 55 + 60 = **$115**. A target $120 above earns 120 − 60 = **$60**.

Win rate needed: 115 ÷ (115 + 60) = **66 %**.

A target $360 above earns $300. Win rate needed: 115 ÷ (115 + 300) = **28 %**.

Same picture, very different trades. The second asks for a much larger move, which happens less often. Only a test tells you **how** often.

> [!question] Practice: Is there anything left after costs?
> In the app this gives a new task with new numbers each time.

## Step 7: What you may and may not say afterwards

Suppose the price then rises to $60,050.

| Statement | Allowed? |
|---|---|
| "The low held, and at least 210 coins were added there." | Yes, it is counted |
| "Forced selling and a patient buyer fit what I saw." | Yes, as a guess |
| "I knew it." | No, it was not written down before |
| "This pattern works." | No, that was one example |
| "The same institution will defend $59,700 again." | No, you never saw who it was |

If it had fallen to $59,400 instead, **every picture up to 14:25 would look the same**. That is why one example proves nothing.

## Step 8: Your turn

Use your logbook and do this ten times, on ten different days, without money:

1. Write the facts before the move.
2. Write what you think, and the second explanation.
3. Write a prediction with a price, a time limit and a point where you are wrong.
4. Wait. Write the result.

Then test whatever the app can test: footprint columns and open interest are available in Research and Backtest. The orderbook and heatmap parts are not ([[AC 3.7 Reading the heatmap - what orders really did|Reading the heatmap: what orders really did]]).

> [!info] Which part of this example can be tested here?
> Delta, stacked imbalances, the close within the candle and open interest can be used in the Builder. Order-flow tests cover at most 14 past days.
>
> A bid that refills and a line that stays bright cannot be tested, because there is no free history of the order book. Build the test without them. If the test fails, ask whether your logbook shows that those two parts really made a difference. That needs at least 50 examples.

## Check yourself

**1. A bid starts at 100 coins, 240 are sold there, and 70 are left. What is the least that was added?**

- A. 70
- B. 210
- C. 340

> [!success]- Answer
> **B. 210** 70 − 100 + 240 = 210.

**2. Why is "sell now" a mistake in the middle of the fast fall?**

- A. The move is already visible to all, and you are behind every faster trader
- B. Selling is not allowed then
- C. The price always bounces

> [!success]- Answer
> **A. The move is already visible to all, and you are behind every faster trader** Seeing the move is not the same as being early.

**3. A losing trade costs $115 in all and a winning one earns $60. Which win rate breaks even?**

- A. 50 %
- B. 66 %
- C. 34 %

> [!success]- Answer
> **B. 66 %** 115 ÷ (115 + 60) is about 0.66.

**4. What does one good example prove?**

- A. That the pattern works
- B. Nothing yet. The same picture can end the other way
- C. That a large buyer is back

> [!success]- Answer
> **B. Nothing yet. The same picture can end the other way** You need many examples, written down before the result.

---

Up: [[Academy Index]] · Previous: [[AC 3.14 The trade list - speed, size and rhythm|The trade list: speed, size and rhythm]] · Next: [[AC 4.1 Orders and how the backtester fills them|Orders and how the backtester fills them]]
