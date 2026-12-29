---
tags: [academy, lesson]
lesson: expectancy
path: required
minutes: 11
source: frontend/src/academy/lessons/p4-06-expectancy.lesson
---

# 4.6 Expectancy: what one trade is worth on average

> **In plain words:** The single number that says whether a way of trading can make money, and how to calculate it after costs.

Up: [[Academy Index]] · Previous: [[AC 4.5 Leverage, margin and liquidation|Leverage, margin and liquidation]] · Next: [[AC 4.7 Drawdowns and losing streaks|Drawdowns and losing streaks]]

| | |
|---|---|
| Path | Phase 4 · Orders, costs and risk · required, in order |
| Kind | General trading knowledge |
| Time | about 11 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson 4.6 · about the Backtest window tab |
| Demonstrations | 0 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC 4.2 Trading costs|Trading costs]] and [[AC 4.3 Stops, targets and R|Stops, targets and R]]

> [!abstract]- Words used here
> - **Edge**: A reason why your trades should earn money on average, after costs.
> - **R**: The amount you risk on a trade. Winning 2R is winning twice that.
> - **Spread**: The gap between the highest bid and the lowest ask.
> - **Stop-loss**: An order that closes a losing trade at a set price.

## What you will learn

1. One number above all
2. In R, so you can compare
3. The same trade, before and after costs
4. From one trade to a month
5. How you can improve expectancy
6. Check yourself (4 questions)

## Step 1: One number above all

**Expectancy** is the average result of one trade after costs.

**Expectancy = win rate × average win − loss rate × average loss**

| Trader | Win rate | Average win | Average loss | Expectancy |
|---|---|---|---|---|
| A | 70 % | $50 | $150 | 35 − 45 = **−$10** |
| B | 40 % | $200 | $100 | 80 − 60 = **+$20** |

A wins far more often and loses money. B is wrong most of the time and earns money.

A high win rate feels good. Expectancy pays.

> [!question] Practice: Expectancy
> In the app this gives a new task with new numbers each time.

## Step 2: In R, so you can compare

**R** is the amount you risk ([[AC 4.3 Stops, targets and R|Stops, targets and R]]). Divide every result by it.

Trader B risks $100: wins are +2 R, losses −1 R. Expectancy: 0.4 × 2 − 0.6 × 1 = **+0.2 R**.

That means: in the long run, each trade earns 20 % of what it risks. Risk $50 and the average is $10. Risk $500 and it is $100.

## Step 3: The same trade, before and after costs

Costs come off every win **and** are added to every loss.

You buy at $60,000. Stop $300 away, target $600 away. Cost in and out: $60.

| | Before costs | After costs |
|---|---|---|
| Win | $600 | $540 |
| Loss | $300 | $360 |
| Reward compared with risk | 2.0 | 1.5 |
| Win rate to break even | 33 % | 40 % |

Break-even win rate = loss ÷ (loss + win) = 360 ÷ 900 = **40 %**.

The costs moved the bar from 33 to 40 %. With a stop of only $100 and a target of $200, it would be 160 ÷ 300 = **53 %**. Small trades suffer most.

> [!question] Practice: Break-even win rate after costs
> In the app this gives a new task with new numbers each time.

## Step 4: From one trade to a month

Expected result = expectancy × number of trades. At +0.2 R and 40 trades a month: **+8 R**.

But luck is huge. The **spread** of the sum grows with the square root of the number of trades. If single trades vary by about 1.5 R:

- typical swing of 40 trades: 1.5 × √40 ≈ **9.5 R**

So a month with this good strategy lands mostly between about −1.5 R and +17.5 R. **A losing month is normal.**

After 400 trades: expected +80 R, typical swing 1.5 × √400 = 30 R. Now the edge shows.

> [!tip] Tip
> Judge a method by expectancy over many trades. Judge yourself by whether you followed the rules.

## Step 5: How you can improve expectancy

| Change | Effect | Hidden price |
|---|---|---|
| Better entries | Higher win rate | Fewer trades |
| Wider target | Larger wins | Lower win rate |
| Tighter stop | Smaller losses | Hit more often |
| Lower costs | Better every time | Waiting orders may not fill |
| Skip the worst situations | Higher average | Must be tested on new data |

Costs are the only item you control fully.

> [!info] Expectancy from a backtest is too high
> You chose the settings after seeing the past. That pulls the average win rate and win size up by luck. Expect less in real life. A common caution is to plan with half of the measured expectancy and to stop if reality is worse than that. Half is a choice and no law.

## Check yourself

**1. Win rate 50 %, average win $150, average loss $100, after costs. What is the expectancy?**

- A. $25
- B. $50
- C. −$25

> [!success]- Answer
> **A. $25** 0.5 × 150 − 0.5 × 100 = 25.

**2. A method wins 85 % of its trades. Is it profitable?**

- A. Yes, clearly
- B. Unknown until you know the size of wins and losses
- C. No

> [!success]- Answer
> **B. Unknown until you know the size of wins and losses** Five large losses can eat 85 small wins.

**3. Expectancy is +0.1 R, and you had a losing month with 20 trades. What follows?**

- A. The method broke
- B. Nothing yet. Luck easily covers +2 R in 20 trades
- C. You should double the size

> [!success]- Answer
> **B. Nothing yet. Luck easily covers +2 R in 20 trades** The typical swing over 20 trades is several R.

**4. Why do costs hurt small targets more?**

- A. Exchanges charge more for them
- B. The same cost is a larger share of a small win
- C. Small targets are reached less often

> [!success]- Answer
> **B. The same cost is a larger share of a small win** $60 is a tenth of $600 and nearly a third of $200.

---

Up: [[Academy Index]] · Previous: [[AC 4.5 Leverage, margin and liquidation|Leverage, margin and liquidation]] · Next: [[AC 4.7 Drawdowns and losing streaks|Drawdowns and losing streaks]]
