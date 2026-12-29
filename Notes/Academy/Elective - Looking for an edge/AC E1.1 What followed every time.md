---
tags: [academy, lesson]
lesson: edge-events
path: optional
minutes: 45
source: frontend/src/academy/lessons/e4-1-events.lesson
---

# E1.1 What followed every time?

> **In plain words:** Take one sentence about the market, find every case of the past and compare it with any other moment. Worked out with the most famous example, RSI below 30, on 3,026 cases.

Up: [[Academy Index]] · Previous: [[AC Q8.7 Locked rules and a counter that cannot forget|Locked rules and a counter that cannot forget]] · Next: [[AC E1.2 How much of it is luck|How much of it is luck?]]

| | |
|---|---|
| Path | Looking for an edge · optional · essential for this app |
| Kind | A tool of this app |
| Time | about 45 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson E1.1 · about the Research window and Terminal tabs |
| Demonstrations | 0 on the chart, 3 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC 6.1 Where an edge can come from|Where an edge can come from]], [[AC 4.2 Trading costs|Trading costs]] and [[AC Q1.5 The laws of averages and the standard error|The laws of averages and the standard error]]

> [!abstract]- Words used here
> - **Funding**: A regular payment between buyers and sellers of a perpetual future.
> - **Perpetual**: A futures contract that never ends.
> - **Slippage**: The difference between the price you wanted and the price you got.
> - **Stop-loss**: An order that closes a losing trade at a set price.

## What you will learn

1. A sentence is not evidence
2. From a sentence to cases
3. What it costs
4. Compared with what?
5. The famous sentence, counted
6. The page, step by step
7. Read it in this order
8. What fools you
9. From the answer to a rule
10. Do it yourself
11. What research says
12. Work it by hand
13. In short
14. Check yourself (6 questions)

## Step 1: A sentence is not evidence

> "When RSI falls below 30, the price bounces."

You have seen it on charts. So has everybody else, because people save the charts on which it worked. Nobody posts a picture of the bounce that did not come.

This lesson replaces memory with counting. You take one sentence, find **every** case of the past, good and bad, and look at what followed. That takes four things, and if one of them is missing, the answer is worth nothing:

1. **An exact condition.** "RSI is low" cannot be counted. "RSI over 14 candles crosses below 30 on the 1-hour chart" can.
2. **A holding time.** "It goes up afterwards" is always true at some point. Decide before you look: after 12 candles.
3. **A comparison.** What would any other moment have given?
4. **The costs** of getting in and out.

In the terminal the command is **WHEN**, in the Research window the first page, **One condition**. Both open the same thing.

## Step 2: From a sentence to cases

How cases are counted decides what comes out. The app counts them exactly as its backtest trades:

- The condition is checked when candle $t$ **closes**.
- You get in at the **opening of the next** candle, $t+1$. Not at the close, which was already over when you knew.
- You get out at the opening of candle $t+1+h$, where $h$ is the holding time.
- While one case is running, no second one begins in the same market.

![[fig-event-cases.svg]]
*Figure: The condition is true at the close of candles 2, 3 and 7, and you hold for 3 candles. The second one does not count: the first case is still running.*

Follow it with numbers. These are opening prices, and $h = 3$:

| Candle | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Opens at | 100 | 99 | 98 | 97 | 99 | 100 | 101 | 100 | 98 | 99 | 97 |
| Condition at its close | no | **yes** | **yes** | no | no | no | **yes** | no | no | no | no |

- **Case 1:** true at the close of 2. In at the opening of 3, at 98. Out at the opening of 6, at 100. Result: 100 / 98 − 1 = **+2.04 %**.
- **Candle 3** is skipped, because case 1 runs until the opening of 6.
- **Case 2:** true at the close of 7. In at the opening of 8, at 100. Out at the opening of 11, at 97. Result: **−3.00 %**.

Two cases, −0.48 % on average.

> [!question] Practice: How many of them count?
> In the app this gives a new task with new numbers each time.

## Step 3: What it costs

Every case pays twice, for getting in and for getting out: the exchange's fee, and the slippage of a hurried order. With the app's usual settings that is about **0.12 %** on the twelve coins of this lesson. A perpetual contract also has funding, which you pay or receive while you hold it.

$$ \text{left} = \pm\left(\frac{O_{t+1+h}}{O_{t+1}} - 1\right) - \text{costs} \mp \text{funding} $$

The upper sign is for buying, the lower one for selling short.

> [!question] Practice: What is left of it?
> In the app this gives a new task with new numbers each time.

## Step 4: Compared with what?

Here is the mistake that makes most "it works" claims worthless. Suppose the market doubled during your test. Then almost every condition is followed by rising prices: RSI below 30, RSI above 70, Tuesdays, full moon. None of them knew anything. **The market did it.**

So the app always asks a second question: what did the price do after *any* moment of the same time? Only the **difference** belongs to the condition.

> The twelve coins of this lesson lost 0.08 % per twelve hours on average in 2026. A signal to sell short that knows nothing would have "earned" that every time.

You can make the comparison stricter with **the same hour of the day**. Some hours are livelier than others, and a condition that mostly comes true at 14:00 should be compared with 14:00.

## Step 5: The famous sentence, counted

Now for real. RSI over 14 candles crosses below 30, 1-hour candles, held for 12 hours. Prices of Binance's perpetual contracts to 24 December 2026.

| | Cases | After 12 hours | Any 12 hours | Difference | Chance does this |
|---|---|---|---|---|---|
| Bitcoin, one year | 99 | −0.22 % | −0.07 % | −0.16 % | 32 times in 100 |
| Twelve coins, one year | 1,121 | −0.07 % | −0.08 % | +0.01 % | 96 times in 100 |
| Twelve coins, three years | 3,026 | −0.00 % | +0.02 % | **−0.02 %** | 82 times in 100 |

Three thousand cases, and nothing. Not a small effect that costs eat up: no effect. After costs of 0.12 % the average case lost.

It gets more interesting when you look closer:

- The price was **higher in 53 % of the cases**, against 49 % at any moment. The case in the middle was up 0.16 %.
- And still the average is zero. The rises are more frequent, but the falls are **larger**: sometimes a low RSI is the beginning of a crash, not its end.

So the people who say "it usually bounces" are right, and lose money all the same. **How often you are right is not what you earn.**

Year by year it wandered: +0.18 % in 2024, −0.16 % in 2025, −0.08 % in 2026. Somebody who tested only 2024 was convinced.

## Step 6: The page, step by step

> [!example] In the app: Research window tab
> The *Show me* button opens the Research window tab and outlines the part described here.
>
> **1. Market and time.** One market, its candles and how far back. With **Further markets** the same condition is counted in up to 20 markets together. More markets bring more cases, but less than you would think: coins fall together.

> [!example] In the app: Research window tab
> The *Show me* button opens the Research window tab and outlines the part described here.
>
> **2. The condition.** The same editor as in the Builder, with every measure of the app. Or pick one of over a hundred ready-made ideas and change it.

> [!example] In the app: Research window tab
> The *Show me* button opens the Research window tab and outlines the part described here.
>
> **3. How to count.** The holding time in candles, the direction, the comparison, and how much of the time is kept back as the unseen part. **Rules tried so far** makes the test stricter the more you have already tried.

> [!warning] Careful
> Set the holding time **before** you see results and leave it alone. The page also shows a few other holding times, so that you can see whether yours was a lucky one. They are there for doubt, not for shopping.

Press **What followed?** and the results stand in the order in which you should read them:

| Part | The question it answers |
|---|---|
| **The verdict** | One sentence: worth testing harder, smaller than its costs, gone in the unseen part, chance does this too, too few cases |
| **The tiles** | How many cases, the move after them, after any moment, the difference, and how often chance does it |
| **Average way of the price** | What happened on the way there, and also before: did the price run into the case? |
| **What chance does with the same pattern** | Where your result lies among thousands of others with the same pattern of cases |
| **How large the moves were** | A small shift of everything, or two or three giant winners? |
| **First part, unseen part, all of it** | Does it still hold in the time that was not looked at? |
| **Other holding times** | Is there a hill around yours, or a single peak? |
| **Where did it work?** | By period, trend, swings, weekday, hour and market. One group must not carry everything |
| **On the way** | The best and the worst moment while it was held, and what a stop would have done |
| **Every case** | The list itself. Look at ten of them on the chart, always |

Above the drawings stands one more line: whether the condition is true **right now**, and since when.

## Step 7: Read it in this order

1. **How many cases, and from how many different days?** Thirty is little. Three hundred from one crash are one.
2. **The difference from any moment**, not the move itself.
3. **What chance does.** "23 of 100" means: throw it away. The next lesson shows where this number comes from.
4. **What is left after costs.** Many effects are real and smaller than the fee.
5. **The unseen part.** The same direction, and still something left?
6. **The neighbours.** 10 and 15 candles should look similar to 12. An effect that lives only at 12 is an accident.
7. **The groups.** If all of it comes from one quarter or one coin, you have found that quarter or that coin.

Stop at the first point that fails. Nobody ever got richer by explaining away point 3.

## Step 8: What fools you

- **Knowing too much.** "When the price is at the low of the day" is known only at the end of the day. The app's measures use closed candles only, but your own sentence can still contain a look ahead.
- **Trying until it fits.** Three RSI levels, five holding times and two directions are 30 attempts. One of them looks good, always. That is what the **research log** is for: it counts what you tried.
- **A few giants.** Ask for the result without the best 5 % of the cases. The page prints it. If the sign turns, you own a lottery ticket, not a rule.
- **Once a day, held for a day.** A condition that comes true at 14:00 every day, held for 24 candles, blocks itself every second day: at 14:00 the next day the first case is just about to end. Hold it for 23.
- **Markets that exist today.** Coins that died are not in the list. For rules that buy weakness this flatters the past.

## Step 9: From the answer to a rule

Suppose a condition survives all of it. Press **Use in a strategy**. The app writes a strategy that does exactly what was counted: the same entry, out after the same time, no stop, no target. Run it in the **Backtest** window first, unchanged. The trades must be the same as your cases. Only then add what makes it yours, one thing at a time: a size, a limit for a day, a stop. Each addition is another attempt, and is counted as one.

> [!tip] Tip
> A stop is not free: it also throws out the cases that would have come back. The table **With a stop at** shows for your condition how often a stop would have been hit and what would have been left, before you build anything.

## Step 10: Do it yourself

> [!example] Exercise: Count the cases
> Write `event_study(opens, on, h)`. `opens` is the list of opening prices, `on[t]` says whether the condition is true at the close of candle `t` (both start at 0). Return three things: the list of candles `t` that count as cases, the average move in percent after them, and the average move in percent after **any** candle. A case needs its way out inside the data, so `t + 1 + h` must exist.
>
> Start from:
> ```python
> def event_study(opens, on, h):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> def event_study(opens, on, h):
>     last = len(opens) - 1 - (1 + h)          # the latest t whose way out exists
>     move = lambda t: (opens[t + 1 + h] / opens[t + 1] - 1) * 100
>     cases, free = [], 0
>     for t in range(last + 1):
>         if on[t] and t >= free:
>             cases.append(t)
>             free = t + 1 + h                 # the opening at which this case ends
>     mean = lambda v: sum(v) / len(v) if v else 0.0
>     return cases, mean([move(t) for t in cases]), mean([move(t) for t in range(last + 1)])
> ```

## Step 11: What research says

The method is old. Fama, Fisher, Jensen and Roll used it in 1969 to see how shares behave around a split (*International Economic Review*), and MacKinlay wrote the standard guide in 1997 (*Journal of Economic Literature*). They call it an **event study**, and its heart is the same as here: the move after the event, minus the move you would have expected anyway.

For chart rules the best-known story has two parts. Brock, Lakonishok and LeBaron (*Journal of Finance*, 1992) tested 26 simple rules on ninety years of the Dow Jones and found differences that chance could not explain. Sullivan, Timmermann and White (*Journal of Finance*, 1999) repeated it with nearly 8,000 rules, took the search itself into account, and looked at the ten years that followed: the best rule of the past no longer earned anything there.

## Step 12: Work it by hand

1. A condition is true at the close of candles 4, 5, 6, 12 and 13. You hold for 5 candles. Which ones become cases?
2. After 200 cases the average move is +0.30 %. Any moment of the same time brought +0.24 %. Costs are 0.12 %. What does the condition know, and what would trading it have left?
3. A condition was followed by a rise in 70 of 100 cases. The rises were 0.4 % on average, the falls 1.1 %. What is the average case?
4. You test RSI at 20, 25 and 30, with holding times of 6, 12 and 24. One of the nine shows "chance does this 6 times in 100". What do you make of it?

> [!info] Solutions
> 1. **4** and **12**. The case from 4 gets in at the opening of 5 and out at the opening of 10, so 5 and 6 are skipped. From 12: in at 13, out at 18, so 13 is skipped.
> 2. It knows 0.30 − 0.24 = **0.06 %**. Trading it would have left 0.30 − 0.12 = +0.18 %, but 0.24 of the 0.30 came from the market. In a market that goes nowhere, 0.06 − 0.12 = **−0.06 %** would be left.
> 3. 0.7 × 0.4 − 0.3 × 1.1 = 0.28 − 0.33 = **−0.05 %**. Right in 70 % of the cases, and a loss before costs.
> 4. Nothing. With nine useless attempts the chance that at least one shows 6 in 100 or better is $1 - 0.94^9$ = 43 %.

## Step 13: In short

- Four things make a sentence testable: an exact condition, a holding time, a comparison, the costs.
- Decide at the close, act at the next opening, and count no second case while one is running.
- Only the difference from any other moment belongs to the condition.
- RSI below 30 was followed by a rise in 53 % of 3,026 cases, and by nothing on average.
- Read the results in order and stop at the first point that fails.

## Check yourself

**1. Why does the app get in at the next opening and not at the close of the candle?**

- A. Because openings are cheaper
- B. Because the condition is only known once the candle has closed, and by then its closing price is past
- C. Because Binance does not allow orders at the close

> [!success]- Answer
> **B. Because the condition is only known once the candle has closed, and by then its closing price is past** Trading at the close of the same candle means knowing the price before you act on it.

**2. A condition is followed by +0.5 % on average. Any moment of the same time brought +0.5 % too. What does the condition know?**

- A. It is worth 0.5 % per trade
- B. It is worth 0.5 % minus costs
- C. Nothing

> [!success]- Answer
> **C. Nothing** The market rose. The condition added nothing to that.

**3. RSI below 30 was followed by a higher price in 53 % of the cases, and the average result was zero. How is that possible?**

- A. The falls were larger than the rises
- B. The calculation contains an error
- C. The costs were already taken off

> [!success]- Answer
> **A. The falls were larger than the rises** More frequent small rises and rarer large falls cancel out.

**4. A condition comes true every day at 09:00 and you hold for 24 one-hour candles. What happens?**

- A. Every day is a case
- B. Every second day is left out, because the case before is still running
- C. The app refuses the test

> [!success]- Answer
> **B. Every second day is left out, because the case before is still running** At the close of the 09:00 candle the earlier case has one more opening to go. Hold for 23 candles instead.

**5. Which result should you look at first?**

- A. What a stop would have done
- B. The best holding time
- C. How many cases there are, and what chance does with the same pattern

> [!success]- Answer
> **C. How many cases there are, and what chance does with the same pattern** If chance does it often, the rest of the page describes noise.

**6. What does "Use in a strategy" write?**

- A. The best version the app could find
- B. A strategy that does exactly what was counted, with the same holding time and no stop
- C. A finished strategy with a stop and a target

> [!success]- Answer
> **B. A strategy that does exactly what was counted, with the same holding time and no stop** It is a starting point whose trades you can compare with the cases.

---

Up: [[Academy Index]] · Previous: [[AC Q8.7 Locked rules and a counter that cannot forget|Locked rules and a counter that cannot forget]] · Next: [[AC E1.2 How much of it is luck|How much of it is luck?]]
