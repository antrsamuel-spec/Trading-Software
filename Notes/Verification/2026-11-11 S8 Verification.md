---
tags: [verification]
date: 2026-11-11
phase: 7
---

# 2026-11-11 S8 Verification

Up: [[Phase 7 - Strategy Builder]] · Session: [[2026-11-11 S8 Phase 7 build]]

> **In plain words:** everything below was actually run.

Separate `TRADING_HOME`, scratch `TRADING_STRATEGIES_DIR`, port 8124; the owner's app on port 8000 was not touched.

| Check | Result |
|---|---|
| `python run.py test` | 468 Python tests passed (122 of them: one causality test per indicator); TypeScript clean; 27 frontend tests passed |
| Hand checks | SMA, EMA, RSI(2) = 75, Bollinger, cross/between/rising, offset and multiplier, trailing stop fill at 103 |
| Negative control | an indicator reading the next bar is caught by the look-ahead check |
| Example strategies | both run on 3000 synthetic bars; look-ahead check passed |
| `scripts/ui_check.mjs` | 67 PASS, 0 FAIL |

## Browser check output

```
PASS  page loads and data arrives
PASS  freshness badge shows data-as-of and staleness  ->  FRESH · data as of 2026-11-11 00:15 CST · staleness 14 min · market open
PASS  readout shows OHLCV for ES 5m  ->  ES 5m2026-11-11 00:10 CSTO 7588.50H 7589.50L 7587.25C 7588.00V 595Overnight
PASS  price and volume panes render
PASS  attribution notice present
PASS  continuity disclosure shown  ->  Yahoo's own continuous front-month series. NOT back-adjusted, and Yahoo does not publish its roll dates, so price jumps appear at rolls (known ones are marked).
PASS  data-check line shown  ->  Data check: 99.01% of expected bars present (38 missing, longest gap 19 bars from 2026-11-05 11:05 CST)
PASS  session shading is painted  ->  {"plain":536,"shaded":1404}
PASS  crosshair updates readout  ->  ES 5m2026-11-10 07:50 CSTO 7532.75H 7532.75L 7523.00C 7523.00V 5,513Overnight || ES 5m2026-11-10 15:40 CSTO 7557.00H 7558.00L 7556.00C 7557.25V 1,832Overnight
PASS  mouse wheel zoom changes the view  ->  ES 5m2026-11-10 04:00 CSTO 7587.25H 7587.50L 7578.00C 7579.50V 2,064Overnight || ES 5m2026-11-10 05:00 CSTO 7579.50H 7579.50L 7573.00C 7575.25V 1,469Overnight
PASS  drag pans the chart
PASS  timeframe switch to 1m  ->  FRESH · data as of 2026-11-11 00:19 CST · staleness 10 min · market open | Cache: 20/21 days local, 1 provider call(s)
PASS  timeframe switch to 15m  ->  FRESH · data as of 2026-11-11 00:15 CST · staleness 15 min · market open | Cache: 21/22 days local, 1 provider call(s)
PASS  timeframe switch to 1h  ->  FRESH · data as of 2026-11-11 00:15 CST · staleness 15 min · market open | Cache: 181/182 days local, 1 provider call(s)
PASS  timeframe switch to 5m  ->  FRESH · data as of 2026-11-11 00:15 CST · staleness 15 min · market open | Cache: 21/21 days local, 0 provider call(s)
PASS  range selector changes the loaded period  ->  Cache: 6/6 days local, 0 provider call(s)
PASS  symbol switch to NQ shows NQ prices  ->  ES close 7588, NQ close 28235.25
PASS  time zone switch changes display  ->  ES 5m2026-11-11 06:10 UTCO 7588.50H 7589.50L 7587.25C 7588.00V 595Overnight
PASS  Databento option disabled without a key
PASS  Yahoo contracts source loads a back-adjusted series  ->  Back-adjusted continuous series built here from individual contracts. Past price levels are shifted and will not match historical quotes.
PASS  stale data turns badge red with a banner  ->  STALE · data as of 2026-10-31 19:00 CDT · staleness 14790 min · market open | STALE: data is 14790 minutes behind the market (limit 60). Do not treat it as current.
PASS  failed load clears chart and says NO DATA  ->  Simulated provider failure
PASS  SMA crossover runs end to end from the UI  ->  Net P&L$19,997.00Trades129Win rate31.8%Average win$1,515.56Average loss-$478.88Profit factor1.47Max drawdown$23,929.00 (23.8%)Sharpe ratio3.29Time in market98.7%Commission paid$903.00Slippage cost$3,225.00
PASS  equity and drawdown charts render
PASS  trade list shown  ->  129 rows
PASS  CSV export downloads the trade list  ->  direction,quantity,entry_time,entry_price,exit_time,exit_price,bars_held,gross_pnl,commission,net_pnl,exit_reason,entry_tag
PASS  re-run on the same data is identical  ->  Identical to the previous run (same data, settings and result fingerprint). | Fingerprint 4e47cbedfc2b1f2a
PASS  breakout with ATR stop runs end to end from the UI  ->  Done: 99 trades over 3814 bars.
PASS  backtest says the commission is an estimate  ->  Unadjusted continuous data: roll jumps can create fake profits or losses.38 expected bars are missing from this data (99.01% present).The default commission is a deliberately high estimate ($3.50 per contract per side, D-055), not your broker's figure. Change it in the Fees step if you know your rat
PASS  overfitting warning shown before running  ->  Warning: Choosing settings by testing many combinations on the same data overfits: the best in-sample result is partly luck and usually looks worse on new data. Judge settings by their out-of-sample column, and treat even that with caution.
PASS  sweep shows in-sample and out-of-sample side by side  ->  4 rows | Settings|In-sample (used to choose)|Out-of-sample (unseen)|Net P&L|Trades|Win %|PF|Sharpe|Max DD|Net P&L|Trades|Win %|PF
PASS  walk-forward runs and reports combined out-of-sample  ->  Combined out-of-sample: $39,631.50 over 58 trades. The same folds in-sample: $16,247.50.
PASS  BTC chart loads from Binance with 24/7 session and BTC prices  ->  {"shown":true,"label":true,"close":73785.1,"source":"binance"} | BTC 5m2026-11-11 00:25 CSTO 73784.0H 73823.4L 73778.1C 73785.1V 123.08124/7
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
PASS  robustness report: stress table, bootstrap and reshuffle  ->  5 stress rows | Drawing the trades again at random: net P&L 5th percentile -$12,191.75, median $18,347.00,
PASS  bootstrap histogram drawn
PASS  stability heatmap: 3 x 2 grid of out-of-sample results  ->  6 cells
PASS  optimizer hands the top setting over with 6 settings tried  ->  6
PASS  deflated Sharpe accounts for the 6 settings tried  ->  Sharpe 3.29 · chance the true Sharpe is above zero (PSR) 81.5% · after 6 setting(s) tried, luck alone would give a best Sharpe of about 1.48; chance this result
PASS  builder combo box offers 160+ indicator choices  ->  162 options
PASS  rules built with the combo box (search 'rsi relative' finds RSI)  ->  true true
PASS  strategy saves and shows a readable summary  ->  Saved as strategies/ui-check-rsi.json | Long entry: RSI(close,14) is below 30Long exit rules: RSI(close,14) is above 60
PASS  builder stages are numbered 1 to 8
PASS  Save and backtest opens Backtest with the builder strategy  ->  builder:ui-check-rsi
PASS  builder strategy backtests and passes the automatic look-ahead check  ->  Done: 19 trades over 3814 bars. | Look-ahead check passed (3 cut points)
PASS  builder strategy optimizes (first two settings varied, stability map shown)  ->  9 rows
PASS  ES footprint says trade data not configured  ->  Trade data not configured for ES. Footprints need every individual trade with its aggressor side, and no free source of that exists for CME futures. Configure a paid trade-data provider (for example Databento), or use BTC or ETH, which use Binance's free data.
PASS  BTC footprint candles drawn in the chart (buyer and seller colours, readout with POC)  ->  {"green":2475,"red":4323} | BTC 15m footprint2026-11-09 09:45 CSTO 75381.7H 75547.7L 75366.7C 75500.0V 3.6kΔ 140Cum Δ 
PASS  ETH footprint candles drawn in the chart (buyer and seller colours, readout with POC)  ->  {"green":1852,"red":6625} | ETH 15m footprint2026-11-09 09:45 CSTO 2141.80H 2151.25L 2141.44C 2146.64V 144kΔ -4.9kCum 
PASS  live footprint loads, labelled approximate, fresh  ->  FRESH · data as of 2026-11-11 00:30 CST · staleness 0 min · market open | BTC 1m footprint2026-11-11 00:30 CSTO 73785.2H 73788.6L 73773.0C 73773.1V 20.8Δ -12.3Cum Δ 4.38POC 73780.0≈ approximate 
PASS  BTC gamma panel labelled ESTIMATE with walls and zero gamma  ->  Price used 74213.79Total GEX -$76.0M per 1% move (est.)Zero gamma 75620 (est.)Call wall 80000 (est.)Put wall 72000 (est.)460 options, 8 expiries, source deribit
PASS  gamma by-strike plot drawn  ->  82 bars
PASS  ES gamma says options data not configured  ->  Options data not configured for ES. Gamma levels need the full options chain with open interest; no free source exists for CME options. BTC and ETH use Deribit's free data.
PASS  no JavaScript or browser errors  ->  Failed to load resource: the server responded with a status of 503 (Service Unavailable) http://localhost:8124/api/footprint?symbol=ES&interval=5m&row_size=0.25&date=2026-11-09&start_hour=13&hours=3 ; Failed to load resource: the server responded with a status of 503 (Service Unavailable) http://loc
```

## Screenshots

![[2026-11-11-s8-builder.png]]
![[2026-11-11-s8-backtest-builder.png]]
![[2026-11-11-s8-optimize-builder.png]]
