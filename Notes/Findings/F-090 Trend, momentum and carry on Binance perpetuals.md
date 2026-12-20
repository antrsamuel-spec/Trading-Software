---
id: F-090
found: 2026-12-20
area: research
tags: [finding]
---

# F-090: Trend, momentum and carry on Binance perpetuals

Index: [[Findings]] · Phase: [[Phase 47 - Documented Edges]] · Script: `scripts/edge_study.py`

> **In plain words:** of three famous strategies, tested once each with rules fixed in advance, trend just passed the bar, momentum just missed it, and carry failed and lost a lot in 2026.

**What:** weekly rebalancing from 2021 to mid-December 2026 (311 weeks), 0.05 % cost, funding included, 672 coins of which 163 no longer trade. Bar for three tries: t = 2.39.

| Rule | Sharpe | t | Deepest fall | First half / second half |
|---|---|---|---|---|
| Trend, 20 largest, 28 days | 1.04 | 2.55 | 18 % | 1.20 / 0.89 |
| Momentum, 40 largest, 21 days | 0.96 | 2.34 | 42 % | 0.52 / 1.36 |
| Ranked carry, 40 largest, 7 days of funding | 0.67 | 1.63 | 52 % | 1.96 / −0.14 |

- Funding of BTC and ETH perpetuals fell from 34 % a year (2021) to 2.8 % (2026).
- Ranked carry in 2026: +102 % from funding, −140 % from prices. Coins with extreme negative funding collapsed while held.
- One coin in one week (ALPACA, before its delisting, April 2025) made about 36 of momentum's 78 points that year.

**Found by:** running the script once; data checks: no gaps, 0.2 % of coin-weeks without funding data.

**Fix / consequence:** the numbers are in lessons Q8.1 to Q8.3. They are a record of the past with a simple cost model (no slippage in thin coins, entry at the weekly close), not a forecast.

**Evidence:** output of `scripts/edge_study.py run`, rules hash `a5cd74e9e8637511`.
