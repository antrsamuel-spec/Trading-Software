---
id: F-110
found: 2026-12-25
area: backtest
tags: [finding]
---

# F-110: The ordinary backtest left funding out

Index: [[Findings]] · Phase: [[Phase 59 - Every Market]] · Solved by: [[D-146 Splits and payments count everywhere|D-146]]

> **In plain words:** a perpetual contract makes its holders pay each other every few hours. The ranking test and the test of two legs counted that; the ordinary backtest, Optimize, Robustness and Portfolio did not. Now all do.

**What:** `run_backtest` had no notion of payments. The page said nothing about it.

**How large:** one bitcoin held long for a year (to 24 December 2026) paid 2,553 dollars, 3.5 % of the price. In 2021 it would have been 30.6 %. Rules that are long and short in turn changed little in 2026:

| Rule on Bitcoin, one year | Without payments | With payments |
|---|---|---|
| Averages of 10 and 30, 1-hour candles | +28,440 $ | +28,371 $ |
| Averages of 20 and 100, 4-hour candles | +73,151 $ | +74,000 $ |
| Averages of 10 and 50, daily candles | +40,707 $ | +40,711 $ |

**Fixed:** engine 1.4.0. **Results of earlier versions are not comparable**; the page shows the version.

**Evidence:** `tests/test_payments.py` (14 tests: who pays, at which second, long and short, partial positions, dividends, missing data).
