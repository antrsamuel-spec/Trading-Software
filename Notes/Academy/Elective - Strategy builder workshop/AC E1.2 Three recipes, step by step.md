---
tags: [academy, lesson]
lesson: builder-recipes
path: optional
minutes: 10
source: frontend/src/academy/lessons/e1-2-builder-recipes.lesson
---

# E1.2 Three recipes, step by step

> **In plain words:** Build three different strategy types in the builder: a trend pullback, an opening-range breakout and an order-flow momentum idea.

Up: [[Academy Index]] · Previous: [[AC E1.1 Building a strategy without code|Building a strategy without code]] · Next: [[AC E1.3 Order-flow strategies and their limits|Order-flow strategies and their limits]]

| | |
|---|---|
| Path | Strategy builder workshop · optional · essential for this app |
| Kind | A tool of this app |
| Time | about 10 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson E1.2 · about the Builder and Backtest tabs |
| Demonstrations | 1 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

## What you will learn

1. Before you build: write the idea in one sentence
2. Recipe 1: buy pullbacks in an uptrend
3. Recipe 2: opening-range breakout on ES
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

Save it, then **Backtest** on ES 1h over 365 days. Then try the same on BTC 1h. Read the warnings, the number of trades and the drawdown before the net P&L.

> [!tip] Tip
> Change one thing at a time, and count every change as a trial (lesson [[AC 5.5 The statistics you need|The statistics you need]]). If you end up trying 30 variants, enter 30 in the robustness lab.

## Step 3: Recipe 2: opening-range breakout on ES

*Idea: the first 30 minutes of the regular session set a range; a close outside it starts a move in that direction.*

1. **When to trade**, mode ALL:
   - Hour of day **is between** 9 and 13 (Chicago time, both ends included: bars from 09:00 to 13:55, after the first 30 minutes of the session).
2. **Long entry**: Close **crosses above** Opening range high (bars = 6 on 5-minute bars, which is 30 minutes).
3. **Short entry**: Close **crosses below** Opening range low (bars = 6).
4. **Exit rules**: Hour of day **is at or above** 14, so trades close before the session ends.
5. **Stops**: stop 1 × ATR; target 2R.
6. **Risk limits**: at most 1 entry per day.

Backtest on ES 5m over the longest range available (59 days). That is a short sample, so treat any result as a first look.

> [!example] On the chart: Opening range
> **In the app:** this step's *Show on the chart* button opens **ES** on **5-minute candles** and marks the high and low of the first 30 minutes of the last regular session, and whether the price broke out afterwards. A card beside the chart reads out the actual numbers.
>
> The opening range of the last regular session, with the first close outside it.
>
> **Without the Academy:** Chart tab → Chart: Candles → Symbol ES → timeframe 5m.

> [!info] Checking the hours
> The builder's time indicators use the exchange's time (Chicago for CME). "Hour of day" is the hour of the bar's open, so 9 means bars starting from 09:00 to 09:55. Check the session lesson ([[AC 1.5 Trading hours and sessions|Trading hours and sessions]]) if you are unsure which hours are regular trading hours. On crypto there is no session open, so the opening range uses the first bars of the UTC day.

## Step 4: Recipe 3: order-flow momentum on BTC

*Idea: when aggressive buyers clearly dominate recent bars, the price tends to keep going for a little while.*

1. **When to trade**: Relative volume (period 20) **is above** 1.2 (only active periods).
2. **Long entry**: Net aggressive share of volume over N bars (period 6) **is above** 0.15.
3. **Short entry**: the same indicator **is below** −0.15.
4. **Exit rules**: leave empty; use the time exit.
5. **Risk limits**: close after 6 bars.

Order-flow indicators need every trade, so backtest on **BTC or ETH**, 15m bars, over up to **14 whole past days**. The first run downloads each day once.

## Step 5: After the backtest

For any recipe that looks interesting:

1. **Optimize** one or two numbers (for example the RSI threshold) and look at the stability map, not just the best cell.
2. **Test robustness**: deflated Sharpe with your honest number of trials, bootstrap, double costs.
3. Check the other market, or another period. An idea that only works on one market and one period is fragile.

Most of the time the honest answer is "no edge after costs". That is a useful result: it took minutes, not months of live trading.

## Check yourself

**1. In recipe 2, why use "Hour of day is at or above 14" as an exit?**

- A. To close trades before the regular session ends rather than holding overnight
- B. Because volume is highest at 14:00
- C. Because the opening range ends at 14:00

> [!success]- Answer
> **A. To close trades before the regular session ends rather than holding overnight** The exit rule closes positions in the afternoon, so the strategy only trades the regular session.

**2. Why do order-flow strategies test at most 14 past days?**

- A. Binance only keeps 14 days
- B. Every individual trade must be loaded, which is heavy, and only whole past days are exact
- C. The builder does not allow more

> [!success]- Answer
> **B. Every individual trade must be loaded, which is heavy, and only whole past days are exact** Order-flow columns are built from every trade in Binance's daily files. The limit keeps tests practical; today is excluded because its file is published tomorrow.

**3. You tried 25 variants of a recipe. What should you enter in the robustness lab's trials field?**

- A. 1, the final version
- B. 25
- C. 0

> [!success]- Answer
> **B. 25** Every variant tried counts as a trial. The deflated Sharpe needs the honest number to correct for luck.

---

Up: [[Academy Index]] · Previous: [[AC E1.1 Building a strategy without code|Building a strategy without code]] · Next: [[AC E1.3 Order-flow strategies and their limits|Order-flow strategies and their limits]]
