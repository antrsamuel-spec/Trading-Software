---
tags: [academy, lesson]
lesson: backtest-buttons
path: optional
minutes: 13
source: frontend/src/academy/lessons/m1-12-backtest-buttons.lesson
---

# E1.12 The Backtest tab: every setting and what it changes

> **In plain words:** Stops, targets, sizing, limits and costs: each choice, what it does behind the scenes, and how it can mislead.

Up: [[Academy Index]] · Previous: [[AC E1.11 The Research tab - every setting and every result|The Research tab: every setting and every result]] · Next: [[AC E1.13 Optimize and Robustness - every setting|Optimize and Robustness: every setting]]

| | |
|---|---|
| Path | Master the edge tools · optional · essential for this app |
| Kind | A tool of this app |
| Time | about 13 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson E1.12 · about the Backtest tab |
| Demonstrations | 0 on the chart, 2 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

> [!abstract]- Words used here
> - **ATR**: The average size of recent candles, gaps included.
> - **Drawdown**: How far the account has fallen from its highest point.
> - **Funding**: A regular payment between buyers and sellers of a perpetual future.
> - **Perpetual**: A futures contract that never ends.
> - **R**: The amount you risk on a trade. Winning 2R is winning twice that.
> - **Slippage**: The difference between the price you wanted and the price you got.
> - **Stop-loss**: An order that closes a losing trade at a set price.
> - **Tick**: The smallest step a price can move.

## What you will learn

1. What the backtester does on each candle
2. Step 3: Stop-loss
3. Take-profit
4. Position size
5. Exit after bars and daily loss limit
6. Step 4: costs
7. The buttons after a run
8. Reading a result in the right order
9. Check yourself (4 questions)

## Step 1: What the backtester does on each candle

1. It tries the orders decided on the **previous** candle: market orders at this candle's open.
2. It checks stops, then take-profits.
3. It updates your account at the close.
4. Your strategy sees the finished candle and decides for the next one.

When a candle touches both your stop and your target, the app assumes the **stop came first**. A limit order fills only if the price goes **through** it. Both rules are strict on purpose.

## Step 2: Step 3: Stop-loss

> [!example] In the app: Backtest tab
> The *Show me* button opens the Backtest tab and outlines the part described here.
>
> All risk settings. Untick the box to use the strategy's own exits.

| Choice | The stop sits | Good | Watch out |
|---|---|---|---|
| Strategy's own | Where the strategy says | Tests the idea as designed | May be none |
| ATR multiple | A number of typical candle ranges away | Adapts to calm and wild days | Wide stops on wild days |
| Fixed points | A fixed price distance | Simple | $100 means different things at $30,000 and $90,000 |
| % of price | A share of the price | Fair across years | Ignores how wild the day is |
| No stop | Nowhere | Shows the bare signal | Losses have no limit |

**ATR** is the average candle range. **ATR bars** is how many candles it averages: fewer reacts faster, more is calmer. 14 is common.

A tight stop gives many small losses and can be hit by noise. A wide stop gives fewer, bigger losses.

## Step 3: Take-profit

- **None**: leave by the strategy's rule or by time.
- **Risk-to-reward (R)**: 2 means twice the stop distance.
- **Fixed points**: a fixed distance.

A take-profit can fill only from the candle **after** your entry, while the stop works at once. That is careful, not kind.

A break-even table, before costs:

| Target | Win rate you need |
|---|---|
| 1 R | 50 % |
| 2 R | 33 % |
| 3 R | 25 % |

## Step 4: Position size

- **Strategy's quantity**: always the same. Best for judging an idea.
- **Risk % of equity per trade**: size is chosen so that the stop loses that share. Profits then build on profits, so early luck changes everything after it.

Study ideas with a fixed size. Add risk sizing later.

## Step 5: Exit after bars and daily loss limit

- **Exit after bars**: closes after N candles. Useful when the Research tab showed an effect that lasts N candles. 0 is off.
- **Daily loss limit**: closes everything and stops until the next day. It protects a nervous trader and rarely improves a bad strategy. 0 is off.

## Step 6: Step 4: costs

> [!example] In the app: Backtest tab
> The *Show me* button opens the Backtest tab and outlines the part described here.
>
> Commission, slippage and starting capital.

| Setting | Standard | What to try |
|---|---|---|
| Commission | 0.05 % per side | Your own fee level |
| Slippage | 1 tick | Several ticks for small coins or fast markets |
| Starting capital | as shown | Your real amount, for honest percentages |

One tick on Bitcoin is tiny. In a fast market, real slippage can be many ticks. If doubling it ruins the result, the result was never safe.

## Step 7: The buttons after a run

| Button | What it does | What it proves |
|---|---|---|
| Re-run on the same data | Same prices, same settings | The result repeats exactly |
| Optimize this setup | Opens Optimize, filled in | Nothing yet |
| Test robustness | Opens Robustness, filled in | Luck and fragility |
| Add to portfolio | Adds it as one part | Nothing yet |
| Download trade list | A file for a spreadsheet | Lets you check each trade |

**Look-ahead check passed** means that hiding the future did not change earlier decisions.

## Step 8: Reading a result in the right order

1. Warnings.
2. Number of trades. Below 30 says almost nothing.
3. Costs paid compared with profit.
4. Equity curve: steady, or one jump?
5. Remove the best trade in your mind. Is it still positive?
6. Maximum drawdown: could you have kept going?
7. Only then net profit.

> [!info] What a backtest cannot know
> - Your order would have changed the book, especially on small coins.
> - Exchanges stop working at the worst moments.
> - The candle shows four prices, not the path between them.
> - You chose the idea after seeing the past.
> - Funding payments on perpetual futures are not part of this backtest's costs. Check them for long holds.

## Check yourself

**1. A candle touches both your stop and your target. What does the app assume?**

- A. The target came first
- B. The stop came first
- C. Both are skipped

> [!success]- Answer
> **B. The stop came first** The candle does not show the order, so the worse case is assumed.

**2. What win rate do you need to break even with a 2 R target, before costs?**

- A. 50 %
- B. About 33 %
- C. 67 %

> [!success]- Answer
> **B. About 33 %** One win of 2 pays for two losses of 1, so one in three is enough.

**3. Why judge a new idea with a fixed size first?**

- A. It earns more
- B. With risk sizing, early luck changes the size of all later trades
- C. It is faster

> [!success]- Answer
> **B. With risk sizing, early luck changes the size of all later trades** A fixed size shows the idea itself.

**4. Profit is $900 and costs paid were $4,000. What should worry you?**

- A. A small error in the costs would erase the profit
- B. The drawdown
- C. Nothing, it is positive

> [!success]- Answer
> **A. A small error in the costs would erase the profit** If costs were 25 % higher, $1,000 more would be gone, and the result would be negative.

---

Up: [[Academy Index]] · Previous: [[AC E1.11 The Research tab - every setting and every result|The Research tab: every setting and every result]] · Next: [[AC E1.13 Optimize and Robustness - every setting|Optimize and Robustness: every setting]]
