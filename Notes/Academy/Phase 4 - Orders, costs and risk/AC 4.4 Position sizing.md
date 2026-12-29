---
tags: [academy, lesson]
lesson: sizing
path: required
minutes: 6
source: frontend/src/academy/lessons/p4-04-sizing.lesson
---

# 4.4 Position sizing

> **In plain words:** How much to trade decides how much a losing streak hurts. Sizing from the stop keeps the money at risk the same on every trade.

Up: [[Academy Index]] · Previous: [[AC 4.3 Stops, targets and R|Stops, targets and R]] · Next: [[AC 4.5 Leverage, margin and liquidation|Leverage, margin and liquidation]]

| | |
|---|---|
| Path | Phase 4 · Orders, costs and risk · required, in order |
| Kind | General trading knowledge |
| Time | about 6 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson 4.4 · about the Backtest window and Builder window tabs |
| Demonstrations | 1 on the chart, 1 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC 4.3 Stops, targets and R|Stops, targets and R]]

> [!abstract]- Words used here
> - **Leverage**: Position size divided by the deposit for it.
> - **Drawdown**: How far the account has fallen from its highest point.
> - **Edge**: A reason why your trades should earn money on average, after costs.
> - **Stop-loss**: An order that closes a losing trade at a set price.

## What you will learn

1. Size matters more than entries
2. Fixed size
3. Sizing from the stop
4. What the app does at the edges
5. Check yourself (3 questions)

## Step 1: Size matters more than entries

Two traders take exactly the same trades. One risks 1% of the account per trade, the other 10%. After ten losses in a row (which happens, lesson [[AC 4.7 Drawdowns and losing streaks|Drawdowns and losing streaks]]):

- the first account is down about 10%;
- the second is down about 65%, and needs to almost triple just to get back.

Position size does not change whether a strategy has an edge. It changes whether you survive long enough for the edge to show.

## Step 2: Fixed size

The simplest method: always trade the same quantity, for example 0.01 BTC. The app's **fixed** sizing does this with the quantity set in the strategy. In the Builder it is a whole number, at least 1 coin.

Fixed size is easy to understand and good for comparing strategies. Its weakness: the money at risk changes with every trade, because stop distances differ. A $2,000 stop on 0.1 BTC risks $200; a $400 stop risks $40.

## Step 3: Sizing from the stop

**Risk % sizing** picks the quantity so that hitting the stop loses about a chosen share of the account:

**quantity = (account × risk %) ÷ (stop distance × value per point)**

Example: $100,000 account, risk 1% = $1,000. Stop $1,500 below the entry on Bitcoin: one coin risks $1,500. $1,000 ÷ $1,500 = 0.6667, so **0.666 BTC** (rounded down to Binance's quantity step of 0.001).

> [!example] On the chart: Sizing from the stop
> **In the app:** this step's *Show on the chart* button opens **BTC** on **15-minute candles** and marks the same example trade, with how many contracts or coins would risk 1% of a $100,000 account. A card beside the chart reads out the actual numbers.
>
> The same example trade as in the previous lesson, with the number of coins that would risk 1% of a $100,000 account.
>
> **Without the Academy:** Chart tab → Chart: Candles → Symbol BTC → timeframe 15m.

> [!example] In the app: Backtest window tab
> The *Show me* button opens the Backtest window tab and outlines the part described here.
>
> In the risk step, choose "Risk %" sizing and set the percentage. It needs a stop, because the risk per trade is the distance to the stop.

> [!question] Practice: Size from the stop
> In the app this gives a new task with new numbers each time.

## Step 4: What the app does at the edges

- If even the **smallest quantity** would risk more than the chosen percentage, the trade is **skipped**, and the result tells you how many were skipped. On crypto that is rare, because quantities come in small steps (0.001 BTC).
- The account value used is the current equity, so positions shrink after losses and grow after gains.

> [!info] Why 1%, and why not more
> Many professional guidelines suggest risking 0.5% to 2% per trade. The reason is the arithmetic of losses: a 50% loss needs a 100% gain to recover. Small risk per trade keeps drawdowns recoverable even through long losing streaks, which every strategy has.
>
> There are mathematical formulas for "optimal" sizing (the Kelly criterion is the best known). They need the true win rate and payoff, which you never know exactly; using backtest numbers overstates them. In practice most traders use a fraction of what such formulas suggest, or simply a small fixed percentage.
>
> What happens with borrowed size is the subject of [[AC 4.5 Leverage, margin and liquidation|Leverage, margin and liquidation]].

## Check yourself

**1. Account $50,000, risk 1%, stop $250 away on ETH. How many ETH?**

- A. 0.5
- B. 2
- C. 5

> [!success]- Answer
> **B. 2** Risk budget $500. Each ETH risks $250. $500 ÷ $250 = 2 ETH.

**2. With risk % sizing, what happens if even the smallest quantity would risk more than the budget?**

- A. The app trades the smallest quantity anyway
- B. The trade is skipped and counted in the result
- C. The stop is moved closer

> [!success]- Answer
> **B. The trade is skipped and counted in the result** The app never exceeds the chosen risk. It skips the trade and tells you how many trades were skipped.

**3. Why does risk % sizing need a stop?**

- A. The risk per trade is defined by the distance to the stop
- B. Because the app cannot trade without a stop
- C. To pay less commission

> [!success]- Answer
> **A. The risk per trade is defined by the distance to the stop** Without a stop, the loss on a trade has no defined size, so there is nothing to divide the risk budget by.

---

Up: [[Academy Index]] · Previous: [[AC 4.3 Stops, targets and R|Stops, targets and R]] · Next: [[AC 4.5 Leverage, margin and liquidation|Leverage, margin and liquidation]]
