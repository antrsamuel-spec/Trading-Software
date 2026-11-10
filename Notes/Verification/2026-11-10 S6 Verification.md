---
tags: [verification]
date: 2026-11-10
phase: 5
---

# 2026-11-10 S6 Verification

Up: [[Phase 5 - Order-flow Strategies]] · Session: [[2026-11-10 S6 Phase 5 build]]

> **In plain words:** everything below was actually run.

Separate `TRADING_HOME`, port 8124; the owner's app on port 8000 was not touched.

| Check | Result |
|---|---|
| `python run.py test` | 321 Python tests passed; TypeScript clean; 19 frontend tests passed |
| Hand-checked imbalance stacks, strategy fills, mirroring, negative control (leaked future delta caught) | pass |
| Live `/api/backtest` BTC 15m, 3 days (2026-11-07..09), each strategy | 288 bars; delta_momentum 16 trades, stacked_imbalance 50, delta_divergence 3; first run 16 s, cached 3 s |
| `scripts/ui_check.mjs` | 54 PASS, 0 FAIL |

Results are NOT evidence of profit; 3 days is far too little to judge any strategy.

## Browser check output

```
PASS  page loads and data arrives
PASS  freshness badge shows data-as-of and staleness  ->  FRESH · data as of 2026-11-10 14:55 CST · staleness 12 min · market open
PASS  readout shows OHLCV for ES 5m  ->  ES 5m2026-11-10 14:50 CSTO 7547.50H 7559.00L 7544.75C 7549.25V 30,468RTH
PASS  price and volume panes render
PASS  attribution notice present
PASS  continuity disclosure shown  ->  Yahoo's own continuous front-month series. NOT back-adjusted, and Yahoo does not publish its roll dates, so price jumps appear at rolls (known ones are marked).
PASS  data-check line shown  ->  Data check: 99.01% of expected bars present (38 missing, longest gap 19 bars from 2026-11-05 11:05 CST)
PASS  session shading is painted  ->  {"plain":686,"shaded":1259}
PASS  crosshair updates readout  ->  ES 5m2026-11-09 23:35 CSTO 7584.75H 7589.50L 7584.50C 7589.50V 525Overnight || ES 5m2026-11-10 07:25 CSTO 7576.25H 7579.75L 7574.00C 7579.25V 3,155Overnight
PASS  mouse wheel zoom changes the view  ->  ES 5m2026-11-09 19:40 CSTO 7584.75H 7586.25L 7582.25C 7583.25V 845Overnight || ES 5m2026-11-09 20:40 CSTO 7582.00H 7583.50L 7579.00C 7583.00V 552Overnight
PASS  drag pans the chart
PASS  timeframe switch to 1m  ->  FRESH · data as of 2026-11-10 14:57 CST · staleness 10 min · market open | Cache: 20/21 days local, 1 provider call(s)
PASS  timeframe switch to 15m  ->  FRESH · data as of 2026-11-10 14:55 CST · staleness 12 min · market open | Cache: 21/22 days local, 1 provider call(s)
PASS  timeframe switch to 1h  ->  FRESH · data as of 2026-11-10 14:55 CST · staleness 12 min · market open | Cache: 181/182 days local, 1 provider call(s)
PASS  timeframe switch to 5m  ->  FRESH · data as of 2026-11-10 14:55 CST · staleness 12 min · market open | Cache: 21/21 days local, 0 provider call(s)
PASS  range selector changes the loaded period  ->  Cache: 6/6 days local, 0 provider call(s)
PASS  symbol switch to NQ shows NQ prices  ->  ES close 7549.25, NQ close 27856
PASS  time zone switch changes display  ->  ES 5m2026-11-10 20:50 UTCO 7547.50H 7559.00L 7544.75C 7549.25V 30,468RTH
PASS  Databento option disabled without a key
PASS  Yahoo contracts source loads a back-adjusted series  ->  Back-adjusted continuous series built here from individual contracts. Past price levels are shifted and will not match historical quotes.
PASS  stale data turns badge red with a banner  ->  STALE · data as of 2026-10-31 19:00 CDT · staleness 14228 min · market open | STALE: data is 14228 minutes behind the market (limit 60). Do not treat it as current.
PASS  failed load clears chart and says NO DATA  ->  Simulated provider failure
PASS  SMA crossover runs end to end from the UI  ->  Net P&L$19,770.50Trades131Win rate32.1%Average win$1,476.63Average loss-$474.70Profit factor1.47Max drawdown$24,073.50 (23.5%)Sharpe ratio3.45Time in market98.9%Commission paid$917.00Slippage cost$3,275.00
PASS  equity and drawdown charts render
PASS  trade list shown  ->  131 rows
PASS  CSV export downloads the trade list  ->  direction,quantity,entry_time,entry_price,exit_time,exit_price,bars_held,gross_pnl,commission,net_pnl,exit_reason,entry_tag
PASS  re-run on the same data is identical  ->  Identical to the previous run (same data, settings and result fingerprint). | Fingerprint f34826edd4cc67ce
PASS  breakout with ATR stop runs end to end from the UI  ->  Done: 98 trades over 3816 bars.
PASS  backtest says the commission is an estimate  ->  Unadjusted continuous data: roll jumps can create fake profits or losses.38 expected bars are missing from this data (99.01% present).The default commission is a deliberately high estimate ($3.50 per contract per side, D-055), not your broker's figure. Change it in the Fees step if you know your rat
PASS  overfitting warning shown before running  ->  Warning: Choosing settings by testing many combinations on the same data overfits: the best in-sample result is partly luck and usually looks worse on new data. Judge settings by their out-of-sample column, and treat even that with caution.
PASS  sweep shows in-sample and out-of-sample side by side  ->  4 rows | Settings|In-sample (used to choose)|Out-of-sample (unseen)|Net P&L|Trades|Win %|PF|Sharpe|Max DD|Net P&L|Trades|Win %|PF
PASS  walk-forward runs and reports combined out-of-sample  ->  Combined out-of-sample: $40,002.50 over 55 trades. The same folds in-sample: $6,169.00.
PASS  BTC chart loads from Binance with 24/7 session and BTC prices  ->  {"shown":true,"label":true,"close":73884.7,"source":"binance"} | BTC 5m2026-11-10 15:00 CSTO 73756.7H 73936.3L 73756.6C 73884.7V 725.0124/7
PASS  BTC source list offers only Binance
PASS  percentage commission field shown for BTC
PASS  BTC backtest runs end to end  ->  Done: 239 trades over 5759 bars.
PASS  risk section appears with ATR stop and 2R target defaults
PASS  fees show standard values and reset to them
PASS  backtest with risk management: summary shown and take-profit exits occur  ->  Risk management: Each entry gets a stop 2 × ATR(14) away, take-profit at 2× the stop distance, and the strategy's quantity. | exits: fast crossed below slow, take profit, protective stop, fast crossed above slow
PASS  steps are numbered 1 to 5 in order
PASS  Optimize this setup opens the optimizer with the same strategy, market and risk  ->  Loaded from the Backtest tab: Moving-average crossover (example) on ES 5m, 20 days, with risk management. Adjust anything below.
PASS  optimizer runs the handed-over setup  ->  3 rows
PASS  order-flow strategy switches the market to BTC with whole past days  ->  BTC,ETH
PASS  order-flow backtest runs on exact trade data  ->  Done: 89 trades over 576 bars. | Order-flow data: exact Binance trade files for 2026-11-08 to 2026-11-09 (whole UTC days; today is not included because i
PASS  order-flow re-run repeats exactly  ->  Identical to the previous run (same data, settings and result fingerprint).
PASS  order-flow setup optimizes  ->  3 rows
PASS  ES footprint says trade data not configured  ->  Trade data not configured for ES. Footprints need every individual trade with its aggressor side, and no free source of that exists for CME futures. Configure a paid trade-data provider (for example Databento), or use BTC or ETH, which use Binance's free data.
PASS  BTC footprint candles drawn in the chart (buyer and seller colours, readout with POC)  ->  {"green":7398,"red":9526} | BTC 15m footprint2026-11-08 09:45 CSTO 76048.4H 76048.5L 76019.8C 76038.9V 140Δ 8.58Cum Δ 
PASS  ETH footprint candles drawn in the chart (buyer and seller colours, readout with POC)  ->  {"green":8994,"red":11856} | ETH 15m footprint2026-11-08 09:45 CSTO 2240.43H 2241.11L 2239.51C 2241.11V 3.7kΔ -721Cum Δ
PASS  live footprint loads, labelled approximate, fresh  ->  FRESH · data as of 2026-11-10 15:08 CST · staleness 0 min · market open | BTC 1m footprint2026-11-10 15:08 CSTO 73989.9H 73994.9L 73987.2C 73994.8V 34.4Δ 11.7Cum Δ 9.03POC 73990.0≈ approximate (
PASS  BTC gamma panel labelled ESTIMATE with walls and zero gamma  ->  Price used 74445.34Total GEX -$60.6M per 1% move (est.)Zero gamma 75743 (est.)Call wall 80000 (est.)Put wall 74000 (est.)447 options, 8 expiries, source deribit
PASS  gamma by-strike plot drawn  ->  84 bars
PASS  ES gamma says options data not configured  ->  Options data not configured for ES. Gamma levels need the full options chain with open interest; no free source exists for CME options. BTC and ETH use Deribit's free data.
PASS  no JavaScript or browser errors  ->  Failed to load resource: the server responded with a status of 503 (Service Unavailable) http://localhost:8124/api/footprint?symbol=ES&interval=5m&row_size=0.25&date=2026-11-08&start_hour=13&hours=3 ; Failed to load resource: the server responded with a status of 503 (Service Unavailable) http://loc
```

## Screenshots

![[2026-11-10-s6-backtest-orderflow.png]]
![[2026-11-10-s6-optimize-orderflow.png]]
