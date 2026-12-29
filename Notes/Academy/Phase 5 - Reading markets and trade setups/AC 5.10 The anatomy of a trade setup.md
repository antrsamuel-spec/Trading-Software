---
tags: [academy, lesson]
lesson: setup-anatomy
path: required
minutes: 12
source: frontend/src/academy/lessons/p5-10-setup-anatomy.lesson
---

# 5.10 The anatomy of a trade setup

> **In plain words:** The eight parts every setup must have, and how to turn "it looks good" into rules a stranger could follow.

Up: [[Academy Index]] · Previous: [[AC 5.9 Options gamma levels (estimates)|Options gamma levels (estimates)]] · Next: [[AC 5.11 Setup 1 - the pullback in a trend|Setup 1: the pullback in a trend]]

| | |
|---|---|
| Path | Phase 5 · Reading markets and trade setups · required, in order |
| Kind | General trading knowledge |
| Time | about 12 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson 5.10 · about the Builder window tab |
| Demonstrations | 0 on the chart, 1 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC 5.4 Context - what kind of market is this|Context: what kind of market is this?]], [[AC 4.6 Expectancy - what one trade is worth on average|Expectancy: what one trade is worth on average]] and [[AC 4.8 Survival - streaks, ruin and your own limits|Survival: streaks, ruin and your own limits]]

> [!abstract]- Words used here
> - **Slippage**: The difference between the price you wanted and the price you got.
> - **Spread**: The gap between the highest bid and the lowest ask.
> - **Stop-loss**: An order that closes a losing trade at a set price.

## What you will learn

1. What a setup is
2. The eight parts
3. Invalidation first
4. Work out the numbers before entering
5. Four ways to enter
6. Four ways to exit
7. Entry quality, graded
8. The one-page form
9. Check yourself (4 questions)

## Step 1: What a setup is

A **setup** is a repeatable situation with fixed rules for what to do. If two people would act differently on the same chart, it is a feeling and no setup.

## Step 2: The eight parts

| Part | Question | Example |
|---|---|---|
| 1. Reason | Who loses to me, and why again tomorrow? | Late sellers get trapped below an old low |
| 2. Context | In which market does it apply? | Range on the 4-hour chart |
| 3. Trigger | What exact event starts it? | 15-minute close back above the low |
| 4. Entry | How do I get in? | Market order at the next open |
| 5. Invalidation | What proves me wrong? | A new low |
| 6. Target | Where do I take profit? | Middle of the range |
| 7. Time limit | When is it over even if nothing happens? | 20 candles |
| 8. Size | How much? | 0.5 % of the account at risk |

Miss one part, and you will invent it in the heat of the moment.

## Step 3: Invalidation first

Most beginners start with the target. Start with the point where the **reason** is gone.

Good: "I bought because the low held. Below the low, the reason is gone."

Bad: "My stop is $100 away, because I do not want to lose more." The market does not know your wish. If $100 is too much, trade **smaller**. Do not move the stop closer.

## Step 4: Work out the numbers before entering

Example: entry $60,300, stop $59,700, target $61,800, cost in and out $60.

| | |
|---|---|
| Loss if wrong | 600 + 60 = **$660** per coin |
| Win if right | 1,500 − 60 = **$1,440** per coin |
| Win ÷ loss | 1,440 ÷ 660 = **2.2** |
| Win rate to break even | 660 ÷ 2,100 = **31 %** |
| Account $10,000, risk 0.5 % | $50 ÷ 660 = 0.0757, so **0.075 BTC** |

Costs were put **into** the risk. So a full loss is about $50, and not more.

> [!question] Practice: Size with the costs included
> In the app this gives a new task with new numbers each time.

## Step 5: Four ways to enter

| Entry | Good | Bad |
|---|---|---|
| Market order at once | You are in | You pay the spread and slippage |
| Waiting limit order | Better price | Filled mostly when the price goes through you |
| Stop order beyond a level | Only in if it moves your way | Worse price, false breaks |
| Wait for the candle to close | Fewer false starts | Later and further from the stop |

None is best. Each changes win rate, price and number of trades together. The backtester uses a market order at the next open for strategies built here.

## Step 6: Four ways to exit

- **Fixed target**: simple, known in advance.
- **Trailing stop**: keeps long moves, gives back part of each one.
- **Time**: leaves when the idea should have worked by now.
- **Reason gone**: for example the close drops under the average you relied on.

Exits usually change a result more than entries do. Test at least two for each setup, and count both as tries.

## Step 7: Entry quality, graded

Give each trade a grade **before** it starts:

- **A**: all rules and the context fit.
- **B**: the rules fit, the context is unclear.
- **C**: a rule is missing. **Do not trade it.**

After 100 trades, compare the average result of A and B. If they are equal, your idea of context adds nothing. That is worth knowing.

> [!example] In the app: Builder window tab
> The *Show me* button opens the Builder window tab and outlines the part described here.
>
> Each part has its place in the Builder: filters are the context, entry rules are the trigger, and stops, targets and limits follow below.

## Step 8: The one-page form

> **Name.** **Reason.** **Context (rule).** **Trigger (rule).** **Entry.** **Stop.** **Target.** **Time limit.** **Size.** **What I do if it gaps past the stop.** **How many tested, with which result.**

The next three lessons fill in this form for three classic setups.

> [!warning] Careful
> The three setups are teaching examples. Nobody has shown that they make money on your market after costs. You will test them.

## Check yourself

**1. What makes something a setup?**

- A. It worked twice last week
- B. Fixed rules that two people would follow in the same way
- C. Many indicators agree

> [!success]- Answer
> **B. Fixed rules that two people would follow in the same way** Without fixed rules you cannot count or test it.

**2. The right stop is $600 away and that is too much money for you. What do you do?**

- A. Move the stop to $200
- B. Trade a smaller position
- C. Leave the stop out

> [!success]- Answer
> **B. Trade a smaller position** The stop belongs where the reason is gone. Size controls the money.

**3. Why put the costs into the risk before sizing?**

- A. A full loss then costs what you planned
- B. Exchanges demand it
- C. It makes the position larger

> [!success]- Answer
> **A. A full loss then costs what you planned** Otherwise each loss is bigger than planned.

**4. A-trades and B-trades earn the same after 100 trades each. What follows?**

- A. Trade only A
- B. Trade only B
- C. Your grading does not separate good from bad

> [!success]- Answer
> **C. Your grading does not separate good from bad** The grade would need to show a difference.

---

Up: [[Academy Index]] · Previous: [[AC 5.9 Options gamma levels (estimates)|Options gamma levels (estimates)]] · Next: [[AC 5.11 Setup 1 - the pullback in a trend|Setup 1: the pullback in a trend]]
