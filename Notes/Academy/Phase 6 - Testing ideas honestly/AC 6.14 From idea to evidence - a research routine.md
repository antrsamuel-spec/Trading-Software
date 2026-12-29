---
tags: [academy, lesson]
lesson: process
path: required
minutes: 7
source: frontend/src/academy/lessons/p6-14-process.lesson
---

# 6.14 From idea to evidence: a research routine

> **In plain words:** A step-by-step routine that uses the app's tools in the right order, and a research journal that keeps you honest.

Up: [[Academy Index]] · Previous: [[AC 6.13 Combining strategies|Combining strategies]] · Next: [[AC 6.15 Time quarters - a popular idea, tested|Time quarters: a popular idea, tested]]

| | |
|---|---|
| Path | Phase 6 · Testing ideas honestly · required, in order |
| Kind | General trading knowledge |
| Time | about 7 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson 6.14 · about the Research window, Builder window, Backtest window, Optimize window and Robustness window tabs |
| Demonstrations | 0 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC 6.11 Robustness - skill, luck or fragile|Robustness: skill, luck or fragile?]]

> [!abstract]- Words used here
> - **Absorption**: Waiting orders take in heavy aggressive trading, and the price does not move on.
> - **Drawdown**: How far the account has fallen from its highest point.
> - **DSR**: The chance that a result beats the best of many useless tries.
> - **Edge**: A reason why your trades should earn money on average, after costs.
> - **IC**: How well a number's order matches the order of the later price changes, from −1 to +1.
> - **In-sample**: The older data used to choose or build something.
> - **Profit factor**: All money won, divided by all money lost.
> - **Stop-loss**: An order that closes a losing trade at a set price.

## What you will learn

1. Why a routine
2. The routine, step by step
3. Keep a research journal
4. Check yourself (3 questions)

## Step 1: Why a routine

The tools in this app can answer almost any "would this have worked?" question in minutes. That speed is also a danger: it is easy to try fifty variations in an afternoon and keep the one that looks best. A fixed routine stops that from happening by accident.

## Step 2: The routine, step by step

1. **Write the idea in one sentence, with a reason.** "After a strong selling bar into the prior-day low, the price tends to bounce, because stops below the low get absorbed." No reason, no test.
2. **Check the signal first** in the Research window (lesson [[AC 6.2 Signal research - does this number predict anything|Signal research: does this number predict anything?]]). Is there any predictive value, in-sample and unseen, bigger than costs? If the verdict is noise, stop here, or rethink.
3. **Build the simplest strategy** that expresses the idea, in the Builder (lesson [[AC 6.3 Building a strategy without code|Building a strategy without code]]). Few rules, standard settings.
4. **Backtest with honest costs** (lessons [[AC 6.8 Reading backtest results|Reading backtest results]] and [[AC 4.2 Trading costs|Trading costs]]). Read the warnings, the number of trades and the drawdown before the profit.
5. **Optimise a little**, only one or two settings, and look at the stability map, not the best cell (lesson [[AC 6.10 Optimizing without fooling yourself|Optimizing without fooling yourself]]).
6. **Test robustness** with the honest number of trials (lesson [[AC 6.11 Robustness - skill, luck or fragile|Robustness: skill, luck or fragile?]]).
7. **Check elsewhere**: another market, another period, another timeframe. A real effect usually shows up, at least weakly, in related places.
8. **Decide and write it down**: keep, drop, or park for later, with the reason.

> [!tip] Tip
> Steps 2 to 6 take minutes in this app. Do them all every time, even when the first result is disappointing. A routine you only follow when results look good is not a routine.

## Step 3: Keep a research journal

For every idea, record:

| Field | Example |
|---|---|
| Date and idea | 2026-11-22: bounce at prior-day low after a strong selling bar |
| Reason it should work | Stops below the low get absorbed by passive buyers |
| What you tested | BTC 15m, 365 days; ETH 15m, 365 days |
| Trials so far | 6 variations |
| Key numbers | Unseen IC 0.01; profit factor 1.04 after costs; DSR 41% |
| Decision | Dropped: smaller than costs |

Writing down failures matters as much as successes: they stop you re-testing the same idea in three months, and they are the honest count of your trials.

> [!info] From research to real money
> A strategy that passes everything here is a candidate, not a proven edge. The usual next steps, none of which this app does for you:
>
> - **Paper trading**: follow it in real time without money for weeks, recording every signal. This checks that you can actually execute it and that the fills match the assumptions.
> - **Small size**: if it still holds, trade the smallest possible size for a long time.
> - **Monitoring**: compare live results with the backtest's range (the bootstrap and reshuffle ranges from the robustness lab are a good guide). Decide in advance what result would make you stop.
>
> Backtests are almost always better than live results, for all the reasons in this Academy. Planning for that is part of the process. None of this is advice to trade.

## Check yourself

**1. The signal lab says "noise" for your idea. What does the routine say?**

- A. Stop or rethink the idea, rather than building and optimising a strategy around it
- B. Optimise until something works
- C. Switch to a shorter timeframe until it is significant

> [!success]- Answer
> **A. Stop or rethink the idea, rather than building and optimising a strategy around it** If the signal itself shows nothing beyond chance, a strategy built on it can only look good by luck.

**2. Why record ideas that failed?**

- A. To make the journal longer
- B. They are part of the honest trial count, and they stop you re-testing the same idea later
- C. Because the app requires it

> [!success]- Answer
> **B. They are part of the honest trial count, and they stop you re-testing the same idea later** Every idea tried raises the bar for the next one. Forgetting failures makes later successes look more convincing than they are.

**3. A strategy passed every test in the app. What is the next sensible step?**

- A. Trade it with full size immediately
- B. Follow it without money (paper trading) and then with very small size, comparing results with the expected range
- C. Optimise it further

> [!success]- Answer
> **B. Follow it without money (paper trading) and then with very small size, comparing results with the expected range** Passing the tests makes it a candidate. Real-time behaviour, execution and costs still need to be checked carefully.

---

Up: [[Academy Index]] · Previous: [[AC 6.13 Combining strategies|Combining strategies]] · Next: [[AC 6.15 Time quarters - a popular idea, tested|Time quarters: a popular idea, tested]]
