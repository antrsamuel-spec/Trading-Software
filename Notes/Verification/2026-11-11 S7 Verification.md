---
tags: [verification]
date: 2026-11-11
phase: 6
---

# 2026-11-11 S7 Verification

Up: [[Phase 6 - Robustness Lab]] · Session: [[2026-11-11 S7 Phase 6 build]]

> **In plain words:** everything below was actually run.

Separate `TRADING_HOME`, port 8124; the owner's app on port 8000 was not touched.

| Check | Result |
|---|---|
| `python run.py test` | 334 Python tests passed; TypeScript clean; 22 frontend tests passed |
| Hand checks | drawdown path, reshuffle bounds, seeded bootstrap, PSR by hand (0.8407), luck benchmark 2.53 for 100 trials (as in the paper), moments of 1..5, stress multipliers |
| Gamma recorder, live | BTC and ETH snapshots saved for 2026-11-11 05:00 UTC within a minute of start; 44 KB per hour |
| `scripts/ui_check.mjs` | 60 PASS, 0 FAIL |

## Browser check output

```
PASS  page loads and data arrives
PASS  freshness badge shows data-as-of and staleness  ->  FRESH · data as of 2026-11-10 23:55 CST · staleness 12 min · market open
PASS  readout shows OHLCV for ES 5m  ->  ES 5m2026-11-10 23:50 CSTO 7591.50H 7591.75L 7588.25C 7589.25V 847Overnight
PASS  price and volume panes render
PASS  attribution notice present
PASS  continuity disclosure shown  ->  Yahoo's own continuous front-month series. NOT back-adjusted, and Yahoo does not publish its roll dates, so price jumps appear at rolls (known ones are marked).
PASS  data-check line shown  ->  Data check: 99.01% of expected bars present (38 missing, longest gap 19 bars from 2026-11-05 11:05 CST)
PASS  session shading is painted  ->  {"plain":531,"shaded":1413}
PASS  crosshair updates readout  ->  ES 5m2026-11-10 07:30 CSTO 7579.50H 7596.75L 7534.75C 7543.75V 25,252Overnight || ES 5m2026-11-10 15:20 CSTO 7553.25H 7555.50L 7552.00C 7553.00V 2,649Overnight
PASS  mouse wheel zoom changes the view  ->  ES 5m2026-11-10 03:40 CSTO 7579.25H 7585.00L 7579.00C 7584.00V 1,438Overnight || ES 5m2026-11-10 04:40 CSTO 7578.25H 7578.25L 7571.50C 7572.25V 2,295Overnight
PASS  drag pans the chart
PASS  timeframe switch to 1m  ->  FRESH · data as of 2026-11-10 23:57 CST · staleness 10 min · market open | Cache: 20/21 days local, 1 provider call(s)
PASS  timeframe switch to 15m  ->  FRESH · data as of 2026-11-10 23:55 CST · staleness 12 min · market open | Cache: 21/22 days local, 1 provider call(s)
PASS  timeframe switch to 1h  ->  FRESH · data as of 2026-11-10 23:55 CST · staleness 12 min · market open | Cache: 181/182 days local, 1 provider call(s)
PASS  timeframe switch to 5m  ->  FRESH · data as of 2026-11-10 23:55 CST · staleness 12 min · market open | Cache: 21/21 days local, 0 provider call(s)
PASS  range selector changes the loaded period  ->  Cache: 6/6 days local, 0 provider call(s)
PASS  symbol switch to NQ shows NQ prices  ->  ES close 7589.25, NQ close 28242.25
PASS  time zone switch changes display  ->  ES 5m2026-11-11 05:50 UTCO 7591.50H 7591.75L 7588.25C 7589.25V 847Overnight
PASS  Databento option disabled without a key
PASS  Yahoo contracts source loads a back-adjusted series  ->  Back-adjusted continuous series built here from individual contracts. Past price levels are shifted and will not match historical quotes.
PASS  stale data turns badge red with a banner  ->  STALE · data as of 2026-10-31 19:00 CDT · staleness 14768 min · market open | STALE: data is 14768 minutes behind the market (limit 60). Do not treat it as current.
PASS  failed load clears chart and says NO DATA  ->  Simulated provider failure
PASS  SMA crossover runs end to end from the UI  ->  Net P&L$19,959.50Trades129Win rate31.8%Average win$1,514.65Average loss-$478.88Profit factor1.47Max drawdown$23,929.00 (23.8%)Sharpe ratio3.28Time in market98.6%Commission paid$903.00Slippage cost$3,225.00
PASS  equity and drawdown charts render
PASS  trade list shown  ->  129 rows
PASS  CSV export downloads the trade list  ->  direction,quantity,entry_time,entry_price,exit_time,exit_price,bars_held,gross_pnl,commission,net_pnl,exit_reason,entry_tag
PASS  re-run on the same data is identical  ->  Identical to the previous run (same data, settings and result fingerprint). | Fingerprint c501592522e5af30
PASS  breakout with ATR stop runs end to end from the UI  ->  Done: 99 trades over 3814 bars.
PASS  backtest says the commission is an estimate  ->  Unadjusted continuous data: roll jumps can create fake profits or losses.38 expected bars are missing from this data (99.01% present).The default commission is a deliberately high estimate ($3.50 per contract per side, D-055), not your broker's figure. Change it in the Fees step if you know your rat
PASS  overfitting warning shown before running  ->  Warning: Choosing settings by testing many combinations on the same data overfits: the best in-sample result is partly luck and usually looks worse on new data. Judge settings by their out-of-sample column, and treat even that with caution.
PASS  sweep shows in-sample and out-of-sample side by side  ->  4 rows | Settings|In-sample (used to choose)|Out-of-sample (unseen)|Net P&L|Trades|Win %|PF|Sharpe|Max DD|Net P&L|Trades|Win %|PF
PASS  walk-forward runs and reports combined out-of-sample  ->  Combined out-of-sample: $39,031.50 over 58 trades. The same folds in-sample: $15,422.50.
PASS  BTC chart loads from Binance with 24/7 session and BTC prices  ->  {"shown":true,"label":true,"close":73844.9,"source":"binance"} | BTC 5m2026-11-11 00:00 CSTO 73895.6H 73913.8L 73825.0C 73844.9V 246.58724/7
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
PASS  order-flow backtest runs on exact trade data  ->  Done: 89 trades over 576 bars. | Order-flow data: exact Binance trade files for 2026-11-08 to 2026-11-09 (whole UTC days; today is not included because i
PASS  order-flow re-run repeats exactly  ->  Identical to the previous run (same data, settings and result fingerprint).
PASS  order-flow setup optimizes  ->  3 rows
PASS  Test robustness opens the Robustness tab with the setup  ->  Moving-average crossover (example) on ES 5m, 20 days · fast=10, slow=30, quantity=1 · no risk layer · from the Backtest tab
PASS  robustness report: stress table, bootstrap and reshuffle  ->  5 stress rows | Drawing the trades again at random: net P&L 5th percentile -$12,191.75, median $18,309.50,
PASS  bootstrap histogram drawn
PASS  stability heatmap: 3 x 2 grid of out-of-sample results  ->  6 cells
PASS  optimizer hands the top setting over with 6 settings tried  ->  6
PASS  deflated Sharpe accounts for the 6 settings tried  ->  Sharpe 3.28 · chance the true Sharpe is above zero (PSR) 81.5% · after 6 setting(s) tried, luck alone would give a best Sharpe of about 1.44; chance this result
PASS  ES footprint says trade data not configured  ->  Trade data not configured for ES. Footprints need every individual trade with its aggressor side, and no free source of that exists for CME futures. Configure a paid trade-data provider (for example Databento), or use BTC or ETH, which use Binance's free data.
PASS  BTC footprint candles drawn in the chart (buyer and seller colours, readout with POC)  ->  {"green":2475,"red":4323} | BTC 15m footprint2026-11-09 09:45 CSTO 75381.7H 75547.7L 75366.7C 75500.0V 3.6kΔ 140Cum Δ 
PASS  ETH footprint candles drawn in the chart (buyer and seller colours, readout with POC)  ->  {"green":1852,"red":6625} | ETH 15m footprint2026-11-09 09:45 CSTO 2141.80H 2151.25L 2141.44C 2146.64V 144kΔ -4.9kCum 
PASS  live footprint loads, labelled approximate, fresh  ->  FRESH · data as of 2026-11-11 00:08 CST · staleness 0 min · market open | BTC 1m footprint2026-11-11 00:08 CSTO 73874.3H 73880.8L 73853.1C 73865.2V 27.4Δ -13.3Cum Δ -22.6POC 73880.0≈ approximate
PASS  BTC gamma panel labelled ESTIMATE with walls and zero gamma  ->  Price used 74308.52Total GEX -$70.2M per 1% move (est.)Zero gamma 75625 (est.)Call wall 80000 (est.)Put wall 72000 (est.)460 options, 8 expiries, source deribit
PASS  gamma by-strike plot drawn  ->  82 bars
PASS  ES gamma says options data not configured  ->  Options data not configured for ES. Gamma levels need the full options chain with open interest; no free source exists for CME options. BTC and ETH use Deribit's free data.
PASS  no JavaScript or browser errors  ->  Failed to load resource: the server responded with a status of 503 (Service Unavailable) http://localhost:8124/api/footprint?symbol=ES&interval=5m&row_size=0.25&date=2026-11-09&start_hour=13&hours=3 ; Failed to load resource: the server responded with a status of 503 (Service Unavailable) http://loc
```

## Screenshots

![[2026-11-11-s7-robustness.png]]
![[2026-11-11-s7-heatmap.png]]
![[2026-11-11-s7-robustness-optimizer.png]]
