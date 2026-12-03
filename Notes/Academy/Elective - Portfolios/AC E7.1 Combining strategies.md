---
tags: [academy, lesson]
lesson: portfolios
path: optional
minutes: 8
source: frontend/src/academy/lessons/e6-1-portfolios.lesson
---

# E7.1 Combining strategies

> **In plain words:** Diversification and correlation, how the Portfolio tab combines strategies, the three weighting methods and their honest limits.

Up: [[Academy Index]] · Previous: [[AC E6.2 Support, resistance and prior-day levels|Support, resistance and prior-day levels]] · Next: [[AC E8.1 Options gamma levels (estimates)|Options gamma levels (estimates)]]

| | |
|---|---|
| Path | Portfolios · optional · relevant |
| Kind | A tool of this app |
| Time | about 8 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson E7.1 · about the Portfolio tab |
| Demonstrations | 0 on the chart, 3 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

> [!abstract]- Words used here
> - **Drawdown**: How far the account has fallen from its highest point.
> - **In-sample**: The older data used to choose or build something.
> - **Sharpe**: Average daily return divided by how much it jumps around, scaled to a year.
> - **Volatility**: How much the price moves, in either direction.

## What you will learn

1. Why combine strategies
2. How to build a portfolio
3. The three weightings
4. What the result shows
5. Check yourself (3 questions)

## Step 1: Why combine strategies

Every strategy has bad stretches. Two strategies that each lose money now and then can be much steadier **together**, if they do not lose at the same time. That is **diversification**.

![[fig-correlation.svg]]
*Figure: Two legs that lose at different times. The combination (yellow) is smoother than either one.*

The key number is **correlation**, which measures how two return streams move together:

| Correlation | Meaning | Diversification |
|---|---|---|
| +1 | Move together | None |
| 0 | Unrelated | Good |
| −1 | Move opposite | Each offsets the other |

Two moderately good strategies with low correlation can produce a better combined result (higher Sharpe, smaller drawdown) than either alone.

## Step 2: How to build a portfolio

1. In the **Backtest** tab, test a setup and press **Add to portfolio**. Repeat for other strategies or markets.
2. Or add legs directly in the Portfolio tab.
3. Choose the **weighting** and the shared **capital**.
4. Press **Run portfolio**, and save it if you want to come back to it.

> [!example] In the app: Portfolio tab
> The *Show me* button opens the Portfolio tab and outlines the part described here.
>
> Step 1, the legs: each leg is one strategy on one market. Legs added from the Backtest tab keep their exact settings.

> [!example] In the app: Portfolio tab
> The *Show me* button opens the Portfolio tab and outlines the part described here.
>
> Step 2, weighting and capital: equal, custom (for example 3 : 1), or inverse volatility.

## Step 3: The three weightings

- **Equal**: each leg gets the same share.
- **Custom**: your own proportions, scaled to 100%.
- **Inverse volatility**: calmer legs get more weight, so each contributes a similar amount of risk.

## Step 4: What the result shows

- the combined **equity curve** and **drawdown**;
- each leg's weight and contribution;
- the **correlation table** between legs;
- how much smaller the combined worst drawdown was than the legs' worst drawdowns added up;
- the same luck and cost checks as single strategies: the chance the result is skill, and double and triple costs.

> [!example] In the app: Portfolio tab
> The *Show me* button opens the Portfolio tab and outlines the part described here.
>
> Step 3, run and save. Results appear below with the correlation table and the diversification figure.

> [!info] Honest limits of the portfolio test
> - **Fractional sizes**: each leg is backtested with the full capital and its profit is scaled by its weight. A 50% weight scales a strategy's position by half, which may fall below the smallest quantity a real account can trade. The result says so.
> - **Inverse-volatility weights are in-sample**: they are chosen using the same data they are tested on, which flatters the result slightly. The result labels them as such.
> - **Daily grid**: legs are combined per UTC calendar day, carrying a leg's value forward on days it has no bars. The Sharpe uses 365 days a year for crypto.
> - **Correlations change**: two strategies that were unrelated for a year can move together in a crash, exactly when diversification is needed most.

## Check yourself

**1. Two strategies have a correlation of +0.95. What does combining them achieve?**

- A. A large drop in drawdown
- B. Very little diversification: they mostly win and lose together
- C. A guaranteed profit

> [!success]- Answer
> **B. Very little diversification: they mostly win and lose together** With correlation near +1, the combination behaves almost like one strategy.

**2. What does inverse-volatility weighting do?**

- A. Gives calmer legs more weight so each contributes a similar amount of risk
- B. Gives the most profitable leg the most weight
- C. Removes the most volatile leg

> [!success]- Answer
> **A. Gives calmer legs more weight so each contributes a similar amount of risk** Weights are proportional to 1 ÷ volatility, so a jumpy leg gets a smaller share.

**3. Why are inverse-volatility weights labelled in-sample?**

- A. Because they use future prices
- B. They are computed from the same data the portfolio is tested on, which flatters the result
- C. Because they change every day

> [!success]- Answer
> **B. They are computed from the same data the portfolio is tested on, which flatters the result** Choosing weights on the test data itself is a mild form of optimisation, so the result is slightly optimistic.

---

Up: [[Academy Index]] · Previous: [[AC E6.2 Support, resistance and prior-day levels|Support, resistance and prior-day levels]] · Next: [[AC E8.1 Options gamma levels (estimates)|Options gamma levels (estimates)]]
