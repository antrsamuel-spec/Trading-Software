---
id: D-112
date: 2026-12-10
status: active
tags: [decision, academy]
---

# D-112: Quant 3, time series

Index: [[DECISIONS]] · Plain English: [[PE-43 Markets as sequences]] · Phase: [[Phase 26 - Quant Time Series]] · Builds on: [[D-111 Quant 2 statistics and inference|D-111]]

> **In plain words:** part 3 of the quant track teaches how prices and volatility behave over time, and how to forecast without cheating.

**Owner request (2026-12-10):** "go ahead with quant 3".

**Decisions:**
- Track `q3` "Time series", 10 lessons (Q3.1-Q3.10): stationarity and variance ratio, Ljung-Box and PACF, AR/MA models and half-life, walk-forward forecasting and Diebold-Mariano, EWMA and volatility targeting, GARCH(1,1) with a grid fit, structural breaks and CUSUM, Engle-Granger cointegration and causal z-scores, the Kalman filter (level and time-varying hedge ratio), realised variance, microstructure noise and seasonality.
- Again numpy and the standard library only. The chi-squared p-value uses the Wilson-Hilferty approximation with `statistics.NormalDist`.
- Three exercises check for look-ahead directly: changing later data must not change earlier forecasts or z-scores.
- Six new drills (`half-life`, `ar-forecast`, `ewma-update`, `garch-long-run`, `garch-forecast`, `vol-scale`); final test `exams/q3.exam`: 18 questions plus 8 drills.

**Not claimed:** that the content was reviewed by a qualified quant (Needs Owner).
