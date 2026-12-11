---
id: D-119
date: 2026-12-11
status: active
tags: [decision, academy]
---

# D-119: Quant 6, machine learning

Index: [[DECISIONS]] · Plain English: [[PE-50 Machine learning without fooling yourself]] · Phase: [[Phase 33 - Quant Machine Learning]] · Previous: [[D-118 Quant 4 deeper format|D-118]]

> **In plain words:** part 6 of the quant track teaches machine learning for trading, with most of the weight on how not to fool yourself with it.

**Owner request (2026-12-11):** "go ahead with quant 6".

**Decisions:**
- Track `q6` "Machine learning", 10 lessons (Q6.1-Q6.10), built in the deeper format from the start (worked example, 3 exercises, 4 hand problems with closed solutions, 48-52 minutes each): the learning problem and bias-variance, ridge and lasso, cross-validation for time series (purging, embargo, walk-forward, nested), classification and calibration, trees/forests/boosting, causal features and triple-barrier labels with uniqueness weights, from predictions to profits (rank IC, fundamental law, costs), overfitting the search (CSCV probability of backtest overfitting, Sharpe haircut), clustering and regimes, neural networks with a checklist for any ML claim.
- Emphasis on discipline over model variety, because market data have a weak, changing signal.
- **The app has no ML model.** The lessons say so and link to what exists: the Signal lab's Spearman IC and t-statistic (formula matches `research/signal.py`), the Robustness tab's trial count, walk-forward evaluation. Statements about the app were checked against the code.
- All exercises use numpy and the standard library only (no scikit-learn), so they run in the browser's Python.
- 6 new drills (`ridge-1d`, `log-loss`, `precision`, `ic-tstat`, `fundamental-law`, `corr-distance`); final test `exams/q6.exam`: 18 questions + 8 drills.

**Not claimed:** that the content was reviewed by a qualified quant (Needs Owner). Nothing here suggests ML strategies are profitable.
