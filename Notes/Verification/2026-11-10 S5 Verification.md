---
tags: [verification]
date: 2026-11-10
phase: 4
---

# 2026-11-10 S5 Verification

Up: [[Phase 4 - Charts, Risk and Gamma]] · Session: [[2026-11-10 S5 Phase 4 build]]

> **In plain words:** everything below was actually run; nothing is claimed from reading the code alone.

All runs used a separate `TRADING_HOME` and port 8124; the owner's app on port 8000 was not touched.

| Check | Result |
|---|---|
| `python run.py test` | 300 Python tests passed; TypeScript check clean; 16 frontend tests passed |
| `scripts/verify_gamma.py BTC 12` / `ETH 12` | PASS: no gap beyond Deribit's rounding ([[F-029 Deribit rounds the gamma it publishes|F-029]]); ETH within 0.41% before rounding allowance |
| `/api/gamma?symbol=BTC` live | 445 options, 8 expiries, put wall 74000, call wall 80000, zero gamma ~75739, FRESH |
| `/api/gamma?symbol=ES` | 503 "Options data not configured" |
| `scripts/ui_check.mjs` (headless Edge) | 50 PASS, 0 FAIL |

## Browser check output

```
PASS  page loads and data arrives
PASS  freshness badge shows data-as-of and staleness  ->  FRESH · data as of 2026-11-10 14:25 CST · staleness 14 min · market open
PASS  readout shows OHLCV for ES 5m  ->  ES 5m2026-11-10 14:20 CSTO 7535.75H 7541.50L 7535.00C 7538.50V 11,963RTH
PASS  price and volume panes render
PASS  attribution notice present
PASS  continuity disclosure shown  ->  Yahoo's own continuous front-month series. NOT back-adjusted, and Yahoo does not publish its roll dates, so price jumps appear at rolls (known ones are marked).
PASS  data-check line shown  ->  Data check: 99.01% of expected bars present (38 missing, longest gap 19 bars from 2026-11-05 11:05 CST)
PASS  session shading is painted  ->  {"plain":687,"shaded":1259}
PASS  crosshair updates readout  ->  ES 5m2026-11-09 23:05 CSTO 7583.25H 7584.50L 7581.75C 7582.00V 564Overnight || ES 5m2026-11-10 06:55 CSTO 7573.75H 7580.50L 7573.25C 7580.25V 2,048Overnight
PASS  mouse wheel zoom changes the view  ->  ES 5m2026-11-09 19:10 CSTO 7577.25H 7580.25L 7572.50C 7578.25V 1,641Overnight || ES 5m2026-11-09 20:10 CSTO 7582.50H 7584.75L 7581.75C 7583.75V 732Overnight
PASS  drag pans the chart
PASS  timeframe switch to 1m  ->  FRESH · data as of 2026-11-10 14:29 CST · staleness 10 min · market open | Cache: 20/21 days local, 1 provider call(s)
PASS  timeframe switch to 15m  ->  FRESH · data as of 2026-11-10 14:25 CST · staleness 14 min · market open | Cache: 21/22 days local, 1 provider call(s)
PASS  timeframe switch to 1h  ->  FRESH · data as of 2026-11-10 14:25 CST · staleness 15 min · market open | Cache: 181/182 days local, 1 provider call(s)
PASS  timeframe switch to 5m  ->  FRESH · data as of 2026-11-10 14:25 CST · staleness 15 min · market open | Cache: 21/21 days local, 0 provider call(s)
PASS  range selector changes the loaded period  ->  Cache: 6/6 days local, 0 provider call(s)
PASS  symbol switch to NQ shows NQ prices  ->  ES close 7538.5, NQ close 27807.75
PASS  time zone switch changes display  ->  ES 5m2026-11-10 20:20 UTCO 7535.75H 7541.50L 7535.00C 7538.50V 11,963RTH
PASS  Databento option disabled without a key
PASS  Yahoo contracts source loads a back-adjusted series  ->  Back-adjusted continuous series built here from individual contracts. Past price levels are shifted and will not match historical quotes.
PASS  stale data turns badge red with a banner  ->  STALE · data as of 2026-10-31 19:00 CDT · staleness 14200 min · market open | STALE: data is 14200 minutes behind the market (limit 60). Do not treat it as current.
PASS  failed load clears chart and says NO DATA  ->  Simulated provider failure
PASS  SMA crossover runs end to end from the UI  ->  Net P&L$19,507.50Trades131Win rate32.1%Average win$1,466.13Average loss-$472.70Profit factor1.46Max drawdown$23,927.50 (23.3%)Sharpe ratio3.30Time in market98.8%Commission paid$655.00Slippage cost$3,275.00
PASS  equity and drawdown charts render
PASS  trade list shown  ->  131 rows
PASS  CSV export downloads the trade list  ->  direction,quantity,entry_time,entry_price,exit_time,exit_price,bars_held,gross_pnl,commission,net_pnl,exit_reason,entry_tag
PASS  re-run on the same data is identical  ->  Identical to the previous run (same data, settings and result fingerprint). | Fingerprint 34868449cac3a5a7
PASS  breakout with ATR stop runs end to end from the UI  ->  Done: 99 trades over 3814 bars.
PASS  backtest warns about the placeholder commission  ->  Unadjusted continuous data: roll jumps can create fake profits or losses.38 expected bars are missing from this data (99.01% present).The default commission is a placeholder. Set your broker's real figure.
PASS  overfitting warning shown before running  ->  Warning: Choosing settings by testing many combinations on the same data overfits: the best in-sample result is partly luck and usually looks worse on new data. Judge settings by their out-of-sample column, and treat even that with caution.
PASS  sweep shows in-sample and out-of-sample side by side  ->  4 rows | Settings|In-sample (used to choose)|Out-of-sample (unseen)|Net P&L|Trades|Win %|PF|Sharpe|Max DD|Net P&L|Trades|Win %|PF
PASS  walk-forward runs and reports combined out-of-sample  ->  Combined out-of-sample: $40,187.50 over 55 trades. The same folds in-sample: $7,860.00.
PASS  BTC chart loads from Binance with 24/7 session and BTC prices  ->  {"shown":true,"label":true,"close":73613.6,"source":"binance"} | BTC 5m2026-11-10 14:35 CSTO 73544.8H 73637.1L 73536.7C 73613.6V 277.26624/7
PASS  BTC source list offers only Binance
PASS  percentage commission field shown for BTC
PASS  BTC backtest runs end to end  ->  Done: 239 trades over 5759 bars.
PASS  risk section appears with ATR stop and 2R target defaults
PASS  fees show standard values and reset to them
PASS  backtest with risk management: summary shown and take-profit exits occur  ->  Risk management: Each entry gets a stop 2 × ATR(14) away, take-profit at 2× the stop distance, and the strategy's quantity. | exits: fast crossed below slow, take profit, protective stop, fast crossed above slow, end of data
PASS  steps are numbered 1 to 5 in order
PASS  Optimize this setup opens the optimizer with the same strategy, market and risk  ->  Loaded from the Backtest tab: Moving-average crossover (example) on ES 5m, 20 days, with risk management. Adjust anything below.
PASS  optimizer runs the handed-over setup  ->  3 rows
PASS  ES footprint says trade data not configured  ->  Trade data not configured for ES. Footprints need every individual trade with its aggressor side, and no free source of that exists for CME futures. Configure a paid trade-data provider (for example Databento), or use BTC or ETH, which use Binance's free data.
PASS  BTC footprint candles drawn in the chart (buyer and seller colours, readout with POC)  ->  {"green":7398,"red":9526} | BTC 15m footprint2026-11-08 09:45 CSTO 76048.4H 76048.5L 76019.8C 76038.9V 140Δ 8.58Cum Δ 
PASS  ETH footprint candles drawn in the chart (buyer and seller colours, readout with POC)  ->  {"green":8994,"red":11856} | ETH 15m footprint2026-11-08 09:45 CSTO 2240.43H 2241.11L 2239.51C 2241.11V 3.7kΔ -721Cum Δ
PASS  live footprint loads, labelled approximate, fresh  ->  FRESH · data as of 2026-11-10 14:40 CST · staleness 0 min · market open | BTC 1m footprint2026-11-10 14:40 CSTO 73613.7H 73621.5L 73600.0C 73609.5V 13.4Δ -6.86Cum Δ -111POC 73610.0≈ approximate 
PASS  BTC gamma panel labelled ESTIMATE with walls and zero gamma  ->  Price used 74074.62Total GEX -$75.4M per 1% move (est.)Zero gamma 75739 (est.)Call wall 80000 (est.)Put wall 74000 (est.)445 options, 8 expiries, source deribit
PASS  gamma by-strike plot drawn  ->  82 bars
PASS  ES gamma says options data not configured  ->  Options data not configured for ES. Gamma levels need the full options chain with open interest; no free source exists for CME options. BTC and ETH use Deribit's free data.
PASS  no JavaScript or browser errors  ->  Failed to load resource: the server responded with a status of 503 (Service Unavailable) http://localhost:8124/api/footprint?symbol=ES&interval=5m&row_size=0.25&date=2026-11-08&start_hour=13&hours=3 ; Failed to load resource: the server responded with a status of 503 (Service Unavailable) http://loc
```

Perpetual continuity label (F-030): after a server restart, `/api/bars?symbol=BTC` returns "Perpetual contract: ... no rolls and no adjustment." and ES still returns Yahoo's text. The 50 browser checks ran just before this one-line fix.

## Screenshots

![[2026-11-10-s5-gamma-btc.png]]
![[2026-11-10-s5-footprint-chart.png]]
![[2026-11-10-s5-backtest-risk.png]]
![[2026-11-10-s5-optimize-seeded.png]]
![[2026-11-10-s5-footprint-live.png]]
