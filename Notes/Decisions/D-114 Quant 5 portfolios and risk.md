---
id: D-114
date: 2026-12-10
status: active
tags: [decision, academy]
---

# D-114: Quant 5, portfolios and risk (deeper format)

Index: [[DECISIONS]] · Plain English: [[PE-45 Combining strategies and surviving bad days]] · Phase: [[Phase 28 - Quant Portfolios]] · Finding: [[F-077 Quant lessons too thin for mastery|F-077]]

> **In plain words:** part 5 of the quant track teaches how to combine strategies, size them and measure risk, in longer lessons with problems to solve by hand.

**Owner request (2026-12-10):** "continue with quant 5", plus the question whether 22-minute lessons are long enough for real understanding (F-077).

**Decisions:**
- Track `q5` "Portfolios and risk", 10 lessons (Q5.1-Q5.10): mean-variance and the tangency portfolio, estimation error and shrinkage, risk contributions and risk parity, factor models and beta hedging, VaR and expected shortfall with Kupiec backtesting, drawdown mathematics, leverage and Kelly growth, correlation regimes (EWMA, conditioning bias, tail dependence), performance measurement (Lo's correction, probabilistic Sharpe ratio), and practical construction (simplex projection, rebalancing bands, walk-forward weights).
- **Deeper format** (F-077): more worked examples, three exercises in most lessons, a "Work it by hand" step with worked solutions in a closed `:::deeper` block, and study times of 50-55 minutes. Enforced in `quant.test.ts`.
- Lessons describe the Portfolio tab as it is (`backtest/portfolio.py`: equal, custom, inverse_vol estimated in-sample with a warning).
- Six new drills (`diversification`, `inverse-vol`, `var-normal`, `kelly-growth`, `hedge-size`, `sharpe-annual`); final test `exams/q5.exam`: 18 questions plus 8 drills.

**Not claimed:** that the content was reviewed by a qualified quant (Needs Owner). Nothing here is advice on leverage or position sizing.
