---
tags: [phase]
phase: 47
---

# Phase 47 - Documented Edges

Up: [[Index]] · Decision: [[D-133 Documented edges before indicators|D-133]] · Session: [[2026-12-20 S50 Documented edges]] · Plain English: [[PE-64 Edges that are written down]] · Finding: [[F-090 Trend, momentum and carry on Binance perpetuals|F-090]]

> **In plain words:** nine new Academy lessons, with exercises and tests.

Branch `phase-47-documented-edges`, built on `main`.

## What was added
- **Quant 8:** [[AC Q8.1 Trend - the oldest documented edge|Trend]], [[AC Q8.2 Carry - being paid to hold|Carry]], [[AC Q8.3 Momentum - winners against losers|Momentum]], [[AC Q8.4 Many small bets - ranking the top coins|Ranking many coins]], [[AC Q8.5 Two legs, one position - spot plus perpetual|Two legs]], [[AC Q8.6 A margin and liquidation simulator|Margin simulator]], [[AC Q8.7 Locked rules and a counter that cannot forget|Locked rules]]. 22 Python exercises and a final test.
- **Phase 7:** [[AC 7.8 When the exchange is the risk|Exchange risk]] and [[AC 7.9 Taxes - an overview, with Germany as the example|Taxes]].
- **Practice tasks:** exchange loss, tax reserve, volatility sizing, days to pay carry costs, rebalancing cost, liquidation of a short.
- **Script:** `scripts/edge_study.py` downloads the data and prints the tables.

## Not built (app tools, proposed as next phases)
1. Trial counter and rule lock across Research, Backtest, Optimize and Robustness (the owner's first choice).
2. Ranking backtest over the top 20 to 50 perpetuals.
3. Spot + perpetual backtest with funding, margin and liquidation.
4. A longer local history of funding and open interest.

## Verification
- `python run.py test`: 834 Python and 303 frontend tests passed; every exercise's solution passes and every starter fails.
- **Full `ui_check.mjs`:** 485 of 485 passed, with the new lessons and one exercise run in the browser's Python.
- Data behind F-090 checked for gaps, missing funding and extreme moves.

## Limits
- The tax lesson rests on the law texts (§ 20 and § 23 EStG, KStTG) and, for the reform plan, on specialist websites. The finance ministry's letter could only be read through summaries. No tax adviser has reviewed it.
- The EU rules on custody come from summaries of MiCA Article 75, not from the regulation itself.
- The facts about Binance in October 2026 come from news reports.
- Not reviewed by a qualified quant.
