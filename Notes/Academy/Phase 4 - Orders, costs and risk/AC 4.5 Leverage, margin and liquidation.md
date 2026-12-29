---
tags: [academy, lesson]
lesson: leverage
path: required
minutes: 11
source: frontend/src/academy/lessons/p4-05-leverage.lesson
---

# 4.5 Leverage, margin and liquidation

> **In plain words:** What leverage really changes, how an account gets liquidated, and how to keep the exchange from closing your trade.

Up: [[Academy Index]] · Previous: [[AC 4.4 Position sizing|Position sizing]] · Next: [[AC 4.6 Expectancy - what one trade is worth on average|Expectancy: what one trade is worth on average]]

| | |
|---|---|
| Path | Phase 4 · Orders, costs and risk · required, in order |
| Kind | General trading knowledge |
| Time | about 11 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson 4.5 · about the Chart window tab |
| Demonstrations | 0 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC 4.4 Position sizing|Position sizing]] and [[AC 4.3 Stops, targets and R|Stops, targets and R]]

> [!abstract]- Words used here
> - **Funding**: A regular payment between buyers and sellers of a perpetual future.
> - **Liquidation**: The exchange closes a trader's position because the deposit is used up.
> - **Perpetual**: A futures contract that never ends.
> - **Stop-loss**: An order that closes a losing trade at a set price.

## What you will learn

1. Three numbers people mix up
2. Liquidation
3. Isolated or cross
4. The right order: stop first, leverage last
5. Why high leverage loses even with the right direction
6. Seeing other people's liquidations
7. What this app shows
8. Check yourself (4 questions)

## Step 1: Three numbers people mix up

- **Position size**: the full value you hold. 0.5 BTC at $60,000 is $30,000.
- **Margin**: the deposit set aside for it, for example $3,000.
- **Leverage**: position size ÷ margin. Here 30,000 ÷ 3,000 = **10 times**.

Your profit and loss come from the **position size**. If Bitcoin rises 1 %, you make $300, whether your margin was $3,000 or $300.

So what does leverage change? Only **how much loss the deposit can take** before the exchange steps in.

> [!question] Practice: Find the leverage
> In the app this gives a new task with new numbers each time.

## Step 2: Liquidation

The exchange must not lose money on you. When your loss has eaten most of the margin, it closes the position. This is **liquidation**.

Three details matter:

- **Safety margin.** The exchange keeps a small part of the position value back, called the **maintenance margin**. So you are closed **before** the deposit reaches zero.
- **Mark price.** Exchanges usually judge you by a smoothed reference price, the **mark price**, and not by the last trade. It is meant to ignore odd single trades.
- **Extra fee.** A liquidation usually costs more than closing the trade yourself.

A rough sum for a long:

**Move to liquidation ≈ 1 ÷ leverage − maintenance margin**

With 10 times leverage and 0.5 % maintenance margin: 10 % − 0.5 % = **9.5 %**. Exact numbers depend on the exchange, the coin and the position size. Look them up before you trade.

> [!question] Practice: How far is liquidation?
> In the app this gives a new task with new numbers each time.

## Step 3: Isolated or cross

| | Isolated margin | Cross margin |
|---|---|---|
| Deposit used | Only what you assigned to this trade | The whole futures balance |
| Liquidation | Sooner | Later |
| Worst case | You lose that deposit | You can lose the whole balance |
| One bad trade can hurt others | No | Yes |

Isolated limits the damage to one trade. Cross gives the trade more room and puts everything at risk.

## Step 4: The right order: stop first, leverage last

Beginners choose leverage first. Do it the other way round:

1. Where is the idea **wrong**? That is the stop.
2. How much do I risk? For example 1 % of $10,000 = $100.
3. Size = risk ÷ stop distance. Stop $600 away: 100 ÷ 600 = 0.1666, rounded down to **0.166 BTC**.
4. Position value: 0.166 × $60,000 = **$9,960**. That is about **1 times** the account.
5. Now check that liquidation is **far beyond** the stop.

Notice the result. Risking 1 % with a 1 % stop needs no more than 1 times your account. If a plan needs 20 times, the stop is tiny or the risk is too big.

> [!warning] Careful
> If liquidation is closer than your stop, the stop does nothing. The exchange closes the trade first.

## Step 5: Why high leverage loses even with the right direction

You expect a rise of 5 %. You are right. But first the price dips 2.5 %.

| Leverage | Liquidated at about | Result |
|---|---|---|
| 5 times | −19.5 % | Survives, makes the profit |
| 20 times | −4.5 % | Survives, barely |
| 50 times | −1.5 % | Closed before the rise |

Same idea, same market, opposite results. The path matters, not only the end.

> [!info] Costs grow with position size, not with the deposit
> Fees are a share of the **position**. With 0.10 % for in and out, 50 times leverage costs 0.10 % × 50 = **5 % of the deposit** for a single trade. Ten such trades without any price move would cost about half the deposit.
>
> Funding works the same way. At 0.01 % per payment and 50 times, each payment is 0.5 % of the deposit.

## Step 6: Seeing other people's liquidations

The indicator **Liquidations** adds a pane under the chart: shorts closed by force above zero, longs below, and markers on the price chart for large ones. The exchange reports only the largest order of each second, so every figure is a lower limit. Without a recorder the pane starts empty and fills while the chart is open. With your own recorder it starts with up to 14 days of history, and times the recorder was off stay blank.

## Step 7: What this app shows

The backtester for one market has no leverage setting and **no liquidation**. (The part **Spot + perpetual** has both, see [[AC Q8.6 A margin and liquidation simulator|A margin and liquidation simulator]].) A test can hold a position that a real exchange would have closed. Keep the position value close to your account value, or check by hand that liquidation lies beyond the stop.

> [!question] Practice: What does funding cost?
> In the app this gives a new task with new numbers each time.

## Check yourself

**1. Two traders hold 1 BTC. One put down $60,000, the other $6,000. Bitcoin rises 1 %. Who makes more dollars?**

- A. The one with $6,000
- B. The one with $60,000
- C. Both make the same

> [!success]- Answer
> **C. Both make the same** Profit comes from the position, and both hold 1 BTC.

**2. Your stop is 4 % away and liquidation is 3 % away. What happens in a fall of 5 %?**

- A. The stop closes the trade at −4 %
- B. The exchange closes it first
- C. Nothing until −5 %

> [!success]- Answer
> **B. The exchange closes it first** The nearer level is reached first.

**3. What should you decide last?**

- A. The stop
- B. The money at risk
- C. The leverage

> [!success]- Answer
> **C. The leverage** Leverage follows from the size, and the size follows from risk and stop.

**4. In isolated margin, what is the most one trade can cost you?**

- A. About the deposit assigned to it
- B. The whole account
- C. Nothing

> [!success]- Answer
> **A. About the deposit assigned to it** Only that deposit is used, though fees and fast markets can add to the cost.

---

Up: [[Academy Index]] · Previous: [[AC 4.4 Position sizing|Position sizing]] · Next: [[AC 4.6 Expectancy - what one trade is worth on average|Expectancy: what one trade is worth on average]]
