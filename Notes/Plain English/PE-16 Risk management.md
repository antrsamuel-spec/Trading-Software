---
tags: [plain-english]
---

# Risk management in the backtester

Up: [[Plain English Index]] · Previous: [[PE-15 Crypto versus futures]] · Next: [[PE-17 Gamma levels]]

## What it adds

A strategy decides **when** to buy or sell. Risk management decides **how much** and **when to get out**:

- **Stop:** sell automatically if the price moves against you by a set amount. You can set it in points, as a multiple of recent average movement (ATR), or as a percentage.
- **Target (risk to reward):** "R" is the distance to your stop. A 2R target closes the trade with profit when the price moves twice that distance in your favour.
- **Sizing:** "fixed" trades the same quantity each time. "Risk %" picks a quantity so that hitting the stop loses about that percentage of your account. If even one unit would risk too much, the trade is skipped and the result tells you how many were skipped.
- **Time exit:** close a trade after N bars.
- **Daily loss limit:** after losing this many dollars in a day, close everything and stop for the day.

## Fees

The usual fees are filled in for you and marked "(standard)". Change them if your broker charges something else; "Reset" puts the standard back.

## From backtest to optimizer

After a backtest, **Optimize this setup ->** sends everything to the Optimize tab, already filled in, so you can test settings around the ones you used.

Technical: [[D-049 Risk management is a layer around any strategy|D-049]], [[D-050 Backtest in numbered steps, hand-over to the optimizer|D-050]], [[D-051 Standard fees filled in, always editable|D-051]]
