---
tags: [academy, lesson]
lesson: builder-recipes
path: required
minutes: 10
source: frontend/src/academy/lessons/p6-05-builder-recipes.lesson
---

# 6.5 Three recipes, step by step

> **In plain words:** Build three different strategy types in the builder: a trend pullback, an opening-range breakout and an order-flow momentum idea.

Up: [[Academy Index]] · Previous: [[AC 6.4 The Builder - every button and choice|The Builder: every button and choice]] · Next: [[AC 6.6 What a backtest is, and the no-peeking rule|What a backtest is, and the no-peeking rule]]

| | |
|---|---|
| Path | Phase 6 · Testing ideas honestly · required, in order |
| Kind | A tool of this app |
| Time | about 10 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson 6.5 · about the Builder window and Backtest window tabs |
| Demonstrations | 1 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC 6.4 The Builder - every button and choice|The Builder: every button and choice]]

> [!abstract]- Words used here
> - **Aggressive**: Trading right now at a price that is already waiting.
> - **ATR**: The average size of recent candles, gaps included.
> - **Drawdown**: How far the account has fallen from its highest point.
> - **Edge**: A reason why your trades should earn money on average, after costs.
> - **R**: The amount you risk on a trade. Winning 2R is winning twice that.
> - **Sharpe**: Average daily return divided by how much it jumps around, scaled to a year.
> - **Stop-loss**: An order that closes a losing trade at a set price.

## What you will learn

1. Before you build: write the idea in one sentence
2. Recipe 1: buy pullbacks in an uptrend
3. Recipe 2: opening-range breakout on the UTC day
4. Recipe 3: order-flow momentum on BTC
5. After the backtest
6. Check yourself (3 questions)

## Step 1: Before you build: write the idea in one sentence

Every recipe below starts with a sentence. If you cannot say why a rule should work, you will not know what its result means. The recipes are **examples for practice**, not recommendations. Each is a hypothesis to test.

## Step 2: Recipe 1: buy pullbacks in an uptrend

*Idea: in an uptrend, short dips tend to be bought.*

1. **When to trade**, mode ALL:
   - Close **is above** EMA (period 100).
2. **Long entry**, mode ALL:
   - RSI (period 3) **is below** 20.
3. **Short entry**: leave empty (long only).
4. **Exit rules**, mode ANY:
   - RSI (period 3) **is above** 60.
5. **Stops**: stop 2 × ATR; no target.
6. **Risk limits**: close after 15 bars.

Save it, then **Backtest** on BTC 1h over 365 days. Then try the same on ETH 1h and on a smaller coin from the ticker search. Read the warnings, the number of trades and the drawdown before the net P&L.

> [!tip] Tip
> Change one thing at a time, and count every change as a trial (lesson [[AC 6.9 The statistics you need|The statistics you need]]). If you end up trying 30 variants, enter 30 in the robustness lab.

## Step 3: Recipe 2: opening-range breakout on the UTC day

*Idea: the first 30 minutes after 00:00 UTC set a range; a close outside it starts a move in that direction.*

1. **When to trade**, mode ALL:
   - Hour of day **is between** 1 and 20 (UTC for crypto, both ends included: from 01:00, after the opening range, to 20:55).
2. **Long entry**: Close **crosses above** Opening range high (bars = 6 on 5-minute bars, which is 30 minutes).
3. **Short entry**: Close **crosses below** Opening range low (bars = 6).
4. **Exit rules**: Hour of day **is at or above** 22, so trades close before the next UTC day begins.
5. **Stops**: stop 1 × ATR; target 2R.
6. **Risk limits**: at most 1 entry per day.

Backtest on BTC 5m over the longest range available (59 days). That is a short sample, so treat any result as a first look.

> [!example] On the chart: Opening range
> **In the app:** this step's *Show on the chart* button opens **BTC** on **5-minute candles** and marks the high and low of the first 30 minutes of the day (from 00:00 UTC for crypto), and whether the price broke out afterwards. A card beside the chart reads out the actual numbers.
>
> The opening range of the last regular session, with the first close outside it.
>
> **Without the Academy:** Chart tab → Chart: Candles → Symbol BTC → timeframe 5m.

> [!info] Checking the hours
> The builder's time indicators use the exchange's time, which for crypto is UTC. "Hour of day" is the hour of the bar's open, so 1 means bars starting from 01:00 to 01:55. Crypto has no session open, so the opening range uses the first bars of the UTC day (lesson [[AC 1.5 Trading hours and the crypto day|Trading hours and the crypto day]]).

## Step 4: Recipe 3: order-flow momentum on BTC

*Idea: when aggressive buyers clearly dominate recent bars, the price tends to keep going for a little while.*

1. **When to trade**: Relative volume (period 20) **is above** 1.2 (only active periods).
2. **Long entry**: Net aggressive share of volume over N bars (period 6) **is above** 0.15.
3. **Short entry**: the same indicator **is below** −0.15.
4. **Exit rules**: leave empty; use the time exit.
5. **Risk limits**: close after 6 bars.

Order-flow indicators need every trade, so backtest on any coin (BTC to start), 15m bars, over up to **14 whole past days**. The first run downloads each day once.

## Step 5: After the backtest

For any recipe that looks interesting:

1. **Optimize** one or two numbers (for example the RSI threshold) and look at the stability map, not just the best cell.
2. **Test robustness**: deflated Sharpe with your honest number of trials, bootstrap, double costs.
3. Check the other market, or another period. An idea that only works on one market and one period is fragile.

Most of the time the honest answer is "no edge after costs". That is a useful result: it took minutes, not months of live trading.

## Check yourself

**1. In recipe 2, why use "Hour of day is at or above 22" as an exit?**

- A. To close trades before the next UTC day, and with it a new opening range, begins
- B. Because volume is highest at 22:00 UTC
- C. Because Binance closes at 22:00

> [!success]- Answer
> **A. To close trades before the next UTC day, and with it a new opening range, begins** Each trade belongs to one day's opening range; closing late in the UTC day keeps days separate.

**2. Why do order-flow strategies test at most 14 past days?**

- A. Binance only keeps 14 days
- B. Every individual trade must be loaded, which is heavy, and only whole past days are exact
- C. The builder does not allow more

> [!success]- Answer
> **B. Every individual trade must be loaded, which is heavy, and only whole past days are exact** Order-flow columns are built from every trade in Binance's daily files. The limit keeps tests practical; today is excluded because its file is published later.

**3. You tried 25 variants of a recipe. What should you enter in the robustness lab's trials field?**

- A. 1, the final version
- B. 25
- C. 0

> [!success]- Answer
> **B. 25** Every variant tried counts as a trial. The deflated Sharpe needs the honest number to correct for luck.

---

Up: [[Academy Index]] · Previous: [[AC 6.4 The Builder - every button and choice|The Builder: every button and choice]] · Next: [[AC 6.6 What a backtest is, and the no-peeking rule|What a backtest is, and the no-peeking rule]]
