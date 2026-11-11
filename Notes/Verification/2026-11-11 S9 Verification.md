---
tags: [verification]
date: 2026-11-11
phase: 8
---

# 2026-11-11 S9 Verification

Up: [[Phase 8 - Portfolio Backtesting]] · Session: [[2026-11-11 S9 Phase 8 build]]

> **In plain words:** everything below was actually run.

Separate `TRADING_HOME`, scratch strategies and portfolios folders, port 8124; the owner's app on port 8000 was not touched.

| Check | Result |
|---|---|
| `python run.py test` | 478 Python tests passed; TypeScript clean; 28 frontend tests passed |
| Hand checks | daily UTC P&L, carry-forward alignment, weights (equal, 3:1 = 75/25, inverse vol 1:10), drawdown, offsetting legs (100% drawdown reduction, correlation -1), weekends dropped |
| API | portfolio net P&L = 0.75 x leg 1 + 0.25 x leg 2; builder leg fingerprint equals the same backtest alone |
| `scripts/ui_check.mjs` | 72 PASS, 0 FAIL |

## Browser check output

```
PASS  page loads and data arrives
PASS  freshness badge shows data-as-of and staleness  ->  FRESH · data as of 2026-11-11 00:40 CST · staleness 14 min · market open
PASS  readout shows OHLCV for ES 5m  ->  ES 5m2026-11-11 00:35 CSTO 7592.25H 7597.50L 7592.25C 7595.25V 2,716Overnight
PASS  price and volume panes render
PASS  attribution notice present
PASS  continuity disclosure shown  ->  Yahoo's own continuous front-month series. NOT back-adjusted, and Yahoo does not publish its roll dates, so price jumps appear at rolls (known ones are marked).
PASS  data-check line shown  ->  Data check: 99.01% of expected bars present (38 missing, longest gap 19 bars from 2026-11-05 11:05 CST)
PASS  session shading is painted  ->  {"plain":537,"shaded":1406}
PASS  crosshair updates readout  ->  ES 5m2026-11-10 08:15 CSTO 7530.50H 7535.00L 7527.50C 7529.75V 5,011Overnight || ES 5m2026-11-10 17:05 CSTO 7549.50H 7552.25L 7548.00C 7551.50V 359Overnight
PASS  mouse wheel zoom changes the view  ->  ES 5m2026-11-10 04:25 CSTO 7582.00H 7582.25L 7576.25C 7577.25V 2,085Overnight || ES 5m2026-11-10 05:25 CSTO 7581.50H 7581.75L 7580.00C 7581.50V 702Overnight
PASS  drag pans the chart
PASS  timeframe switch to 1m  ->  FRESH · data as of 2026-11-11 00:43 CST · staleness 11 min · market open | Cache: 20/21 days local, 1 provider call(s)
PASS  timeframe switch to 15m  ->  FRESH · data as of 2026-11-11 00:40 CST · staleness 14 min · market open | Cache: 21/22 days local, 1 provider call(s)
PASS  timeframe switch to 1h  ->  FRESH · data as of 2026-11-11 00:40 CST · staleness 14 min · market open | Cache: 181/182 days local, 1 provider call(s)
PASS  timeframe switch to 5m  ->  FRESH · data as of 2026-11-11 00:40 CST · staleness 14 min · market open | Cache: 21/21 days local, 0 provider call(s)
PASS  range selector changes the loaded period  ->  Cache: 6/6 days local, 0 provider call(s)
PASS  symbol switch to NQ shows NQ prices  ->  ES close 7595.25, NQ close 28267.5
PASS  time zone switch changes display  ->  ES 5m2026-11-11 06:35 UTCO 7592.25H 7597.50L 7592.25C 7595.25V 2,716Overnight
PASS  Databento option disabled without a key
PASS  Yahoo contracts source loads a back-adjusted series  ->  Back-adjusted continuous series built here from individual contracts. Past price levels are shifted and will not match historical quotes.
PASS  stale data turns badge red with a banner  ->  STALE · data as of 2026-10-31 19:00 CDT · staleness 14815 min · market open | STALE: data is 14815 minutes behind the market (limit 60). Do not treat it as current.
PASS  failed load clears chart and says NO DATA  ->  Simulated provider failure
PASS  SMA crossover runs end to end from the UI  ->  Net P&L$19,702.50Trades130Win rate31.5%Average win$1,515.56Average loss-$476.80Profit factor1.46Max drawdown$23,929.00 (23.8%)Sharpe ratio3.25Time in market98.8%Commission paid$910.00Slippage cost$3,250.00
PASS  equity and drawdown charts render
PASS  trade list shown  ->  130 rows
PASS  CSV export downloads the trade list  ->  direction,quantity,entry_time,entry_price,exit_time,exit_price,bars_held,gross_pnl,commission,net_pnl,exit_reason,entry_tag
PASS  re-run on the same data is identical  ->  Identical to the previous run (same data, settings and result fingerprint). | Fingerprint 440ff407f0ef6c5c
PASS  breakout with ATR stop runs end to end from the UI  ->  Done: 99 trades over 3814 bars.
PASS  backtest says the commission is an estimate  ->  Unadjusted continuous data: roll jumps can create fake profits or losses.38 expected bars are missing from this data (99.01% present).The default commission is a deliberately high estimate ($3.50 per contract per side, D-055), not your broker's figure. Change it in the Fees step if you know your rat
PASS  overfitting warning shown before running  ->  Warning: Choosing settings by testing many combinations on the same data overfits: the best in-sample result is partly luck and usually looks worse on new data. Judge settings by their out-of-sample column, and treat even that with caution.
PASS  sweep shows in-sample and out-of-sample side by side  ->  4 rows | Settings|In-sample (used to choose)|Out-of-sample (unseen)|Net P&L|Trades|Win %|PF|Sharpe|Max DD|Net P&L|Trades|Win %|PF
PASS  walk-forward runs and reports combined out-of-sample  ->  Combined out-of-sample: $38,569.00 over 58 trades. The same folds in-sample: $15,624.00.
PASS  BTC chart loads from Binance with 24/7 session and BTC prices  ->  {"shown":true,"label":true,"close":73556.1,"source":"binance"} | BTC 5m2026-11-11 00:45 CSTO 73624.2H 73679.4L 73540.0C 73556.1V 689.24724/7
PASS  BTC source list offers only Binance
PASS  percentage commission field shown for BTC
PASS  BTC backtest runs end to end  ->  Done: 239 trades over 5759 bars.
PASS  risk section appears with ATR stop and 2R target defaults
PASS  fees show standard values and reset to them
PASS  backtest with risk management: summary shown and take-profit exits occur  ->  Risk management: Each entry gets a stop 2 × ATR(14) away, take-profit at 2× the stop distance, and the strategy's quantity. | exits: protective stop, fast crossed below slow, take profit, fast crossed above slow
PASS  steps are numbered 1 to 5 in order
PASS  Optimize this setup opens the optimizer with the same strategy, market and risk  ->  Loaded from the Backtest tab: Moving-average crossover (example) on ES 5m, 20 days, with risk management. Adjust anything below.
PASS  optimizer runs the handed-over setup  ->  3 rows
PASS  order-flow strategy switches the market to BTC with whole past days  ->  BTC,ETH
PASS  order-flow backtest runs on exact trade data  ->  Done: 112 trades over 576 bars. | Order-flow data: exact Binance trade files for 2026-11-09 to 2026-11-10 (whole UTC days; today is not included because i
PASS  order-flow re-run repeats exactly  ->  Identical to the previous run (same data, settings and result fingerprint).
PASS  order-flow setup optimizes  ->  3 rows
PASS  Test robustness opens the Robustness tab with the setup  ->  Moving-average crossover (example) on ES 5m, 20 days · fast=10, slow=30, quantity=1 · no risk layer · from the Backtest tab
PASS  robustness report: stress table, bootstrap and reshuffle  ->  5 stress rows | Drawing the trades again at random: net P&L 5th percentile -$13,437.50, median $17,190.00,
PASS  bootstrap histogram drawn
PASS  stability heatmap: 3 x 2 grid of out-of-sample results  ->  6 cells
PASS  optimizer hands the top setting over with 6 settings tried  ->  6
PASS  deflated Sharpe accounts for the 6 settings tried  ->  Sharpe 3.26 · chance the true Sharpe is above zero (PSR) 81.3% · after 6 setting(s) tried, luck alone would give a best Sharpe of about 1.41; chance this result
PASS  builder combo box offers 160+ indicator choices  ->  162 options
PASS  rules built with the combo box (search 'rsi relative' finds RSI)  ->  true true
PASS  strategy saves and shows a readable summary  ->  Saved as strategies/ui-check-rsi.json | Long entry: RSI(close,14) is below 30Long exit rules: RSI(close,14) is above 60
PASS  builder stages are numbered 1 to 8
PASS  Save and backtest opens Backtest with the builder strategy  ->  builder:ui-check-rsi
PASS  builder strategy backtests and passes the automatic look-ahead check  ->  Done: 20 trades over 3814 bars. | Look-ahead check passed (3 cut points)
PASS  builder strategy optimizes (first two settings varied, stability map shown)  ->  9 rows
PASS  Add to portfolio builds legs from Backtest (ES and BTC)  ->  2 legs
PASS  portfolio runs: legs, correlation, diversification and stress  ->  Done: 2 legs over 21 active days. | Diversification: the legs' drawdowns add up to -$20,077.52 on their own, but the portfolio's worst drawdown was -$14,811
PASS  portfolio equity chart drawn
PASS  custom weights 3 : 1 become 75% / 25%  ->  75.0%,25.0%
PASS  portfolio saves  ->  Saved as portfolios/ui-check-portfolio.json
PASS  ES footprint says trade data not configured  ->  Trade data not configured for ES. Footprints need every individual trade with its aggressor side, and no free source of that exists for CME futures. Configure a paid trade-data provider (for example Databento), or use BTC or ETH, which use Binance's free data.
PASS  BTC footprint candles drawn in the chart (buyer and seller colours, readout with POC)  ->  {"green":2475,"red":4323} | BTC 15m footprint2026-11-09 09:45 CSTO 75381.7H 75547.7L 75366.7C 75500.0V 3.6kΔ 140Cum Δ 
PASS  ETH footprint candles drawn in the chart (buyer and seller colours, readout with POC)  ->  {"green":1852,"red":6625} | ETH 15m footprint2026-11-09 09:45 CSTO 2141.80H 2151.25L 2141.44C 2146.64V 144kΔ -4.9kCum 
PASS  live footprint loads, labelled approximate, fresh  ->  FRESH · data as of 2026-11-11 00:55 CST · staleness 0 min · market open | BTC 1m footprint2026-11-11 00:55 CSTO 73569.2H 73600.0L 73569.2C 73599.9V 20.4Δ 17.3Cum Δ 2.61POC 73600.0≈ approximate (
PASS  BTC gamma panel labelled ESTIMATE with walls and zero gamma  ->  Price used 74054.35Total GEX -$83.8M per 1% move (est.)Zero gamma 75598 (est.)Call wall 80000 (est.)Put wall 72000 (est.)460 options, 8 expiries, source deribit
PASS  gamma by-strike plot drawn  ->  82 bars
PASS  ES gamma says options data not configured  ->  Options data not configured for ES. Gamma levels need the full options chain with open interest; no free source exists for CME options. BTC and ETH use Deribit's free data.
PASS  no JavaScript or browser errors  ->  Failed to load resource: the server responded with a status of 503 (Service Unavailable) http://localhost:8124/api/footprint?symbol=ES&interval=5m&row_size=0.25&date=2026-11-09&start_hour=13&hours=3 ; Failed to load resource: the server responded with a status of 503 (Service Unavailable) http://loc
```

## Screenshots

![[2026-11-11-s9-portfolio.png]]
