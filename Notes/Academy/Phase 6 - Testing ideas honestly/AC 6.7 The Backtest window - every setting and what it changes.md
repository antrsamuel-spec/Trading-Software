---
tags: [academy, lesson]
lesson: backtest-buttons
path: required
minutes: 13
source: frontend/src/academy/lessons/p6-07-backtest-buttons.lesson
---

# 6.7 The Backtest window: every setting and what it changes

> **In plain words:** Stops, targets, sizing, limits and costs: each choice, what it does behind the scenes, and how it can mislead.

Up: [[Academy Index]] · Previous: [[AC 6.6 What a backtest is, and the no-peeking rule|What a backtest is, and the no-peeking rule]] · Next: [[AC 6.8 Reading backtest results|Reading backtest results]]

| | |
|---|---|
| Path | Phase 6 · Testing ideas honestly · required, in order |
| Kind | A tool of this app |
| Time | about 13 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson 6.7 · about the Backtest window tab |
| Demonstrations | 0 on the chart, 2 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC 6.6 What a backtest is, and the no-peeking rule|What a backtest is, and the no-peeking rule]] and [[AC 4.4 Position sizing|Position sizing]]

> [!abstract]- Words used here
> - **ATR**: The average size of recent candles, gaps included.
> - **Expectancy**: The average result of one trade after costs.
> - **Leverage**: Position size divided by the deposit for it.
> - **Funding**: A regular payment between buyers and sellers of a perpetual future.
> - **Liquidation**: The exchange closes a trader's position because the deposit is used up.
> - **R**: The amount you risk on a trade. Winning 2R is winning twice that.
> - **Slippage**: The difference between the price you wanted and the price you got.
> - **Stop-loss**: An order that closes a losing trade at a set price.
> - **Tick**: The smallest step a price can move.

## What you will learn

1. Step 3: Stop-loss
2. Take-profit
3. Position size
4. Exit after bars and daily loss limit
5. Step 4: costs
6. The buttons after a run
7. What a backtest cannot know
8. Check yourself (4 questions)

## Step 3: Stop-loss

> [!example] In the app: Backtest window tab
> The *Show me* button opens the Backtest window tab and outlines the part described here.
>
> All risk settings. Untick the box to use the strategy's own exits.

| Choice | The stop sits | Good | Watch out |
|---|---|---|---|
| Strategy's own | Where the strategy says | Tests the idea as designed | May be none |
| ATR multiple | A number of typical candle ranges away | Adapts to calm and wild days | Wide stops on wild days |
| Fixed points | A fixed price distance | Simple | $100 means different things at $30,000 and $90,000 |
| % of price | A share of the price | Fair across years | Ignores how wild the day is |
| No stop | Nowhere | Shows the bare signal | Losses have no limit |

**ATR bars** is how many candles it averages: fewer reacts faster, more is calmer. 14 is common.

A tight stop gives many small losses and can be hit by noise. A wide stop gives fewer, bigger losses.

## Take-profit

- **None**: leave by the strategy's rule or by time.
- **Risk-to-reward (R)**: 2 means twice the stop distance.
- **Fixed points**: a fixed distance.

A take-profit can fill only from the candle **after** your entry, while the stop works at once. That is careful, not kind.

How targets and win rates belong together: [[AC 4.3 Stops, targets and R|Stops, targets and R]] and [[AC 4.6 Expectancy - what one trade is worth on average|Expectancy: what one trade is worth on average]].

## Position size

- **Strategy's quantity**: always the same. Best for judging an idea.
- **Risk % of equity per trade**: size is chosen so that the stop loses that share. Profits then build on profits, so early luck changes everything after it.

Study ideas with a fixed size. Add risk sizing later.

## Exit after bars and daily loss limit

- **Exit after bars**: closes after N candles. Useful when the Research window showed an effect that lasts N candles. 0 is off.
- **Daily loss limit**: closes everything and stops until the next day. It protects a nervous trader and rarely improves a bad strategy. 0 is off.

## Step 4: costs

> [!example] In the app: Backtest window tab
> The *Show me* button opens the Backtest window tab and outlines the part described here.
>
> Commission, slippage and starting capital.

| Setting | Standard | What to try |
|---|---|---|
| Commission | 0.05 % per side | Your own fee level |
| Slippage | 1 tick | Several ticks for small coins or fast markets |
| Starting capital | as shown | Your real amount, for honest percentages |

One tick on Bitcoin is tiny. In a fast market, real slippage can be many ticks. If doubling it ruins the result, the result was never safe.

## The buttons after a run

| Button | What it does | What it proves |
|---|---|---|
| Re-run on the same data | Same prices, same settings | The result repeats exactly |
| Optimize this setup | Opens Optimize, filled in | Nothing yet |
| Test robustness | Opens Robustness, filled in | Luck and fragility |
| Add to portfolio | Adds it as one part | Nothing yet |
| Download trade list | A file for a spreadsheet | Lets you check each trade |

**Look-ahead check passed** means that hiding the future did not change earlier decisions.

## What a backtest cannot know

- Your order would have changed the book, especially on small coins.
- Exchanges stop working at the worst moments.
- A candle shows four prices and not the path between them.
- You chose the idea after seeing the past.
- There is no liquidation and no leverage limit ([[AC 4.5 Leverage, margin and liquidation|Leverage, margin and liquidation]]).
- **Funding** is charged and credited at the moment it was paid, on the position held then, and dividends of shares too ([[AC E4.6 Funding, dividends and splits in a test|Funding, dividends and splits in a test]]). If the payments could not be loaded, a warning says so and the result leaves them out.

## Check yourself

**1. Why judge a new idea with a fixed size first?**

- A. It earns more
- B. With risk sizing, early luck changes the size of all later trades
- C. It is faster

> [!success]- Answer
> **B. With risk sizing, early luck changes the size of all later trades** A fixed size shows the idea itself.

**2. Profit is $900 and costs paid were $4,000. What should worry you?**

- A. A small error in the costs would erase the profit
- B. The drawdown
- C. Nothing, it is positive

> [!success]- Answer
> **A. A small error in the costs would erase the profit** If costs were 25 % higher, $1,000 more would be gone, and the result would be negative.

**3. A take-profit and a stop are both set. Which one can act on the entry candle?**

- A. The take-profit
- B. The stop
- C. Neither

> [!success]- Answer
> **B. The stop** The stop works at once, the take-profit only from the next candle. That is the careful choice.

**4. Re-run on the same data says Identical. What did you prove?**

- A. The strategy works
- B. The same inputs give the same result
- C. The costs are right

> [!success]- Answer
> **B. The same inputs give the same result** It proves that the result repeats exactly, and nothing about profit.

---

Up: [[Academy Index]] · Previous: [[AC 6.6 What a backtest is, and the no-peeking rule|What a backtest is, and the no-peeking rule]] · Next: [[AC 6.8 Reading backtest results|Reading backtest results]]
