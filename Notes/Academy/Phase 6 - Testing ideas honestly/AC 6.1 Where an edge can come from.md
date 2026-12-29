---
tags: [academy, lesson]
lesson: edge-map
path: required
minutes: 10
source: frontend/src/academy/lessons/p6-01-edge-map.lesson
---

# 6.1 Where an edge can come from

> **In plain words:** What an edge is, the price it has to beat, and which tool in this app answers which question.

Up: [[Academy Index]] · Previous: [[AC 5.13 Setup 3 - the failed break|Setup 3: the failed break]] · Next: [[AC 6.2 Signal research - does this number predict anything|Signal research: does this number predict anything?]]

| | |
|---|---|
| Path | Phase 6 · Testing ideas honestly · required, in order |
| Kind | General trading knowledge |
| Time | about 10 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson 6.1 · about the Chart window and Research window tabs |
| Demonstrations | 0 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC 3.17 Putting it together - one move, read from start to finish|Putting it together: one move, read from start to finish]] and [[AC 4.6 Expectancy - what one trade is worth on average|Expectancy: what one trade is worth on average]]

> [!abstract]- Words used here
> - **Footprint**: A candle that shows what was bought and sold at each price.
> - **Funding**: A regular payment between buyers and sellers of a perpetual future.
> - **Open interest**: How many contracts are open right now.
> - **Stop-loss**: An order that closes a losing trade at a set price.

## What you will learn

1. What an edge is
2. The price every idea must beat
3. The trade-off between speed and size
4. Which tool answers which question
5. Four ways these tools fool people
6. Check yourself (3 questions)

## Step 1: What an edge is

An **edge** is a reason why your trades should make money on average, after all costs, over many trades.

One good trade is not an edge. A coin can land on heads five times in a row.

An idea needs three parts before it deserves your time:

1. **Who is on the other side?** Someone must be willing to give you the money. For example, a trader who is forced to sell.
2. **Why does it keep working?** If it is easy and big, faster traders will take it.
3. **How would I know I am wrong?** If nothing could change your mind, you cannot test it.

## Step 2: The price every idea must beat

A round trip costs about **0.10 %** with the standard settings ([[AC 4.2 Trading costs|Trading costs]]). A pattern that moves Bitcoin by 0.03 % on average cannot pay for itself, even if it is real.

> [!warning] Careful
> Most order-flow patterns are small and last seconds. Beating the cost is usually the hardest part. Finding the pattern is easier.

> [!question] Practice: Is there anything left after costs?
> In the app this gives a new task with new numbers each time.

## Step 3: The trade-off between speed and size

| You hold for | Typical move | Is the cost a problem? | Who you compete with |
|---|---|---|---|
| Seconds | Tiny | Yes, almost always | Computers next to the exchange |
| Minutes to an hour | Small | Often | Fast traders and bots |
| Hours to days | Larger | Less | Funds, other people |

You cannot win a speed race from a home computer. Data reaches you late, and your order travels back even later. Use these tools to understand **minutes to days**, and leave milliseconds to machines.

## Step 4: Which tool answers which question

| Question | Tool | Lesson |
|---|---|---|
| Which orders are waiting right now? | Orderbook | [[AC 3.4 The orderbook (DOM) - every button and number\|The orderbook (DOM): every button and number]] |
| How have waiting orders changed? | Heatmap | [[AC 3.6 The heatmap and the Orderbook profile - every button and colour\|The heatmap and the Orderbook profile: every button and colour]] |
| Who was in a hurry inside this candle? | Footprint | [[AC 3.13 The footprint - every button and number\|The footprint: every button and number]] |
| How fast and how big are the trades? | Trade list and small candles | [[AC 3.16 The trade list - speed, size and rhythm\|The trade list: speed, size and rhythm]] |
| Who is crowded on one side? | Funding, open interest, gamma | [[AC 5.8 Positioning - funding, open interest, ratios and DVOL\|Positioning: funding, open interest, ratios and DVOL]] |
| Does this number predict anything? | Research | [[AC 6.2 Signal research - does this number predict anything\|Signal research: does this number predict anything?]] |
| Would a full set of rules have paid? | Backtest | [[AC 6.7 The Backtest window - every setting and what it changes\|The Backtest window: every setting and what it changes]] |
| Was it skill, luck or a fluke? | Optimize and Robustness | [[AC 6.10 Optimizing without fooling yourself\|Optimizing without fooling yourself]] |

The first five help you **notice** things. The last three tell you whether what you noticed is **real**.

## Step 5: Four ways these tools fool people

- **You remember the hits.** A big order stopped the price once, and you forget the ten it did not stop.
- **You explain afterwards.** Every move looks obvious once it is over.
- **You try until something works.** Luck then looks like skill ([[AC 6.9 The statistics you need|The statistics you need]]).
- **You mix up "at the same time" with "before".** Buying and rising prices happen together. That does not tell you what happens next.

> [!info] What research says about order flow
> Two findings come up again and again in academic work on stock markets:
>
> - Over short periods, price changes line up closely with the balance between orders arriving, leaving and trading on each side (Cont, Kukanov and Stoikov, 2014). This is mostly about the **same** moment, so it explains a move more than it predicts one.
> - When far more is waiting at the best buy price than at the best sell price, the next small price change is up more often than down (for example Gould and Bonart, 2016). The predicted move is about one price step, which is usually less than the cost of trading it.
>
> These results are from stocks. Whether they hold on a given coin, and whether anything is left after costs, has to be tested.

## Check yourself

**1. A pattern moves Bitcoin up by 0.04 % on average. In and out costs 0.10 %. What follows?**

- A. It is an edge, because it is positive
- B. It may be real, but trading it on its own loses money
- C. It must be a data error

> [!success]- Answer
> **B. It may be real, but trading it on its own loses money** The average gain is smaller than the cost, so each trade loses about 0.06 % on average.

**2. Which question should come first when you have an idea?**

- A. Which settings give the best backtest?
- B. Who loses the money I would win, and why do they keep doing it?
- C. Which coin is moving most today?

> [!success]- Answer
> **B. Who loses the money I would win, and why do they keep doing it?** Without a reason for the other side to keep losing, a good-looking result is probably luck.

**3. Buying and rising prices happen in the same minute. What does that tell you about the next minute?**

- A. It will rise as well
- B. Nothing yet
- C. It will fall

> [!success]- Answer
> **B. Nothing yet** "At the same time" is not "before". Only a test of the next minute can answer.

---

Up: [[Academy Index]] · Previous: [[AC 5.13 Setup 3 - the failed break|Setup 3: the failed break]] · Next: [[AC 6.2 Signal research - does this number predict anything|Signal research: does this number predict anything?]]
