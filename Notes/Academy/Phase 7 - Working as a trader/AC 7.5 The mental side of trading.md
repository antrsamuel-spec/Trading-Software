---
tags: [academy, lesson]
lesson: psychology
path: required
minutes: 6
source: frontend/src/academy/lessons/p7-05-psychology.lesson
---

# 7.5 The mental side of trading

> **In plain words:** Losing streaks, tilt, overconfidence and the biases that make backtests and live trading feel different. Knowing them helps you plan for them.

Up: [[Academy Index]] · Previous: [[AC 7.4 Journal and review - learning from your own record|Journal and review: learning from your own record]] · Next: [[AC 7.6 The working day of a trader|The working day of a trader]]

| | |
|---|---|
| Path | Phase 7 · Working as a trader · required, in order |
| Kind | General trading knowledge |
| Time | about 6 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson 7.5 |
| Demonstrations | 0 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC 7.4 Journal and review - learning from your own record|Journal and review: learning from your own record]]

> [!abstract]- Words used here
> - **Leverage**: Position size divided by the deposit for it.
> - **Drawdown**: How far the account has fallen from its highest point.
> - **Edge**: A reason why your trades should earn money on average, after costs.
> - **Stop-loss**: An order that closes a losing trade at a set price.

## What you will learn

1. Backtests do not feel like anything
2. Common traps
3. Expectations
4. Check yourself (3 questions)

## Step 1: Backtests do not feel like anything

In a backtest, a ten-trade losing streak is a dip in a line. In real trading, it is two weeks of losing money, doubting the method, and being tempted to change it. Most traders abandon good methods during normal drawdowns and keep bad ones during lucky streaks.

The robustness lab's reshuffled drawdowns (lesson [[AC 4.7 Drawdowns and losing streaks|Drawdowns and losing streaks]]) are useful here: they tell you, in advance, how bad a normal bad stretch can get. Deciding what you will do at those depths **before** they happen is far easier than deciding during them.

## Step 2: Common traps

| Trap | What it looks like | A counter-measure |
|---|---|---|
| **Tilt** | Trading bigger or more often after losses, to "win it back" | A daily loss limit; stop for the day when it is hit |
| **Overconfidence** | Raising size after a few wins | Fixed risk per trade (lesson [[AC 4.4 Position sizing\|Position sizing]]) |
| **Recency bias** | The last few trades feel more important than the last hundred | Judge on the full record, not the latest trades |
| **Confirmation bias** | Looking for evidence that an idea works, ignoring the rest | Write the test plan before seeing results |
| **Hindsight** | "It was obvious" after the fact | Only count rules defined in advance |
| **Overfitting by hand** | Tweaking rules after every loss | Count every change as a trial |
| **Loss aversion** | Moving stops further away to avoid taking a loss | Stops placed at entry and never widened |

> [!tip] Tip
> The backtester's **daily loss limit** and **maximum entries per day** in the builder exist for these reasons. They cap the damage of a bad day in testing, and practising with them builds the habit for real trading.

## Step 3: Expectations

- Most retail traders lose money, especially with leverage and short timeframes. That is not a reason to give up learning; it is a reason to test thoroughly and risk little.
- A small, steady edge that survives costs is a good outcome. Huge backtest returns usually mean an error, look-ahead or overfitting.
- Variance is large. Even a genuinely good strategy can lose for months.

> [!info] Why your brain finds patterns that are not there
> People are very good at seeing patterns, even in random data. Show someone a random price series and they will find trends, head-and-shoulders patterns and support levels. This was useful for survival and is harmful in markets, where most short-term movement is close to random.
>
> The tools in this app are designed against that instinct: out-of-sample tests, multiple-testing corrections, bootstrap ranges, cost stress. When your eye and the statistics disagree, trust the statistics, and then check the statistics' assumptions.

## Check yourself

**1. After three losses you double your size to recover faster. What is this called?**

- A. Tilt: changing behaviour to win losses back
- B. Diversification
- C. Position sizing

> [!success]- Answer
> **A. Tilt: changing behaviour to win losses back** Increasing risk after losses is a classic tilt pattern and can turn a normal drawdown into a disaster.

**2. Why decide in advance what you will do in a deep drawdown?**

- A. Drawdowns never happen if you plan for them
- B. Decisions made in the middle of a losing streak are usually emotional and worse
- C. The app requires a plan

> [!success]- Answer
> **B. Decisions made in the middle of a losing streak are usually emotional and worse** Knowing the expected range of drawdowns (from the robustness lab) lets you act on a plan instead of fear.

**3. A backtest shows 400% a year with tiny drawdowns. What is the most likely explanation?**

- A. An excellent strategy
- B. An error, look-ahead or overfitting
- C. Low costs

> [!success]- Answer
> **B. An error, look-ahead or overfitting** Results that look too good almost always come from a flaw in the test. Check the warnings, the look-ahead check and out-of-sample results.

---

Up: [[Academy Index]] · Previous: [[AC 7.4 Journal and review - learning from your own record|Journal and review: learning from your own record]] · Next: [[AC 7.6 The working day of a trader|The working day of a trader]]
