---
tags: [plain-english]
---

# Portfolios: strategies together

Up: [[Plain English Index]] · Previous: [[PE-20 Strategy builder]] · Next: [[PE-22 Positioning data and the signal lab]]

## Why

Two strategies that each lose money now and then can be calmer together, if they don't lose at the same time. That's **diversification**. The Portfolio tab shows whether that happens.

## How to use it

1. In **Backtest**, test a setup, then press **Add to portfolio →**. Repeat for other strategies or markets (ES, BTC...). Or add legs directly in the Portfolio tab.
2. Choose how to split the money: **equal**, **custom** (e.g. 3 : 1), or **inverse volatility** (calmer legs get more).
3. **Run portfolio.**

## What you see

- The combined equity curve and drawdown.
- Each leg's weight and contribution.
- A **correlation** table: +1 means two legs move together (no help), 0 unrelated, −1 they offset each other.
- How much smaller the portfolio's worst drawdown was than the legs' drawdowns added up.
- The same robustness checks as single strategies: chance the result is skill, and double/triple costs.

## Honest limits

- A weight of 50% on a one-contract strategy counts as half a contract, which real accounts can't trade. It's an approximation.
- Inverse-volatility weights are chosen using the same data they're tested on, which flatters the result.

Technical: [[D-071 How portfolio legs are combined|D-071]], [[D-072 Builder strategies keep their own risk settings in a portfolio|D-072]], [[D-073 Portfolio robustness and saved portfolios|D-073]]
