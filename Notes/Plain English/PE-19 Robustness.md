---
tags: [plain-english]
---

# Robustness: skill, luck, or fragile?

Up: [[Plain English Index]] · Previous: [[PE-18 Order-flow strategies]] · Next: [[PE-20 Strategy builder]]

A good backtest can be **luck**. The Robustness tab runs four kinds of checks.

## A. Luck from trying settings (deflated Sharpe)

If you try 100 settings, one will look great by chance. The **deflated Sharpe ratio** asks: how likely is it that this result beats the best one luck alone would give after that many tries? Above 95% is strong; below 80% means luck explains it as well as skill. Enter honestly how many settings you tried. When you come from the optimizer, it's counted for you.

## B. Same trades, different luck (bootstrap)

The computer re-draws your trades at random thousands of times. If many of those versions lose money, the result depends on a few lucky trades.

## C. How bad could the drawdown have been?

The same trades in a different order give a different worst losing streak. Plan for the bad case, not the one that happened.

## D. Higher costs

The same test with double and triple fees and slippage. If the profit disappears, the edge is thinner than the uncertainty in costs.

## Stability map (Optimize tab)

Vary two settings and you get a coloured grid. Look for a **broad green area**. One bright square among red ones is usually luck.

All numbers repeat exactly when run again (fixed random seed). None of this proves a strategy works; it catches results that probably don't. Research only, not advice.

Technical: [[D-062 Robustness tests and their formulas|D-062]], [[D-063 Deflated Sharpe uses the settings actually tried|D-063]], [[D-064 Robustness results are seeded and repeatable|D-064]], [[D-065 Stability map instead of a single best setting|D-065]]
