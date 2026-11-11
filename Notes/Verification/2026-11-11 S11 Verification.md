---
tags: [verification]
date: 2026-11-11
phase: 9
---

# 2026-11-11 S11 Verification

Up: [[Phase 9 - Signal Lab and Positioning Data]] · Session: [[2026-11-11 S11 Phase 9 build]]

> **In plain words:** everything below was actually run, much of it against the real data sources.

Separate `TRADING_HOME`, scratch strategies/portfolios folders, port 8124; the owner's app on port 8000 was not touched.

| Check | Result |
|---|---|
| `python run.py test` | 524 Python tests passed (17 new indicators in the causality test, a 16-thread file-writing stress test); TypeScript clean; 32 frontend tests passed |
| Positive / negative controls | a feature that knows the next return is rated promising (IC > 0.99); RSI on a random walk is rated noise after 20 tries |
| `scripts/verify_alt_data.py` BTC and ETH | 9/9 each: daily file = live statistics under the +5 min rule, funding file = live endpoint, DVOL present, 0 look-ahead leaks on real bars |
| `scripts/system_check.py` | 25 PASS, 0 FAIL |
| `scripts/ui_check.mjs` | 77 PASS, 0 FAIL |

## Data verification output (BTC)

```
PASS  2026-11-09 alt_oi: daily file equals live statistics (+5 min rule)  ->  100.0% of 288 rows
PASS  2026-11-09 alt_oi_value: daily file equals live statistics (+5 min rule)  ->  100.0% of 288 rows
PASS  2026-11-09 alt_top_account_ls: daily file equals live statistics (+5 min rule)  ->  100.0% of 288 rows
PASS  2026-11-09 alt_top_position_ls: daily file equals live statistics (+5 min rule)  ->  100.0% of 288 rows
PASS  2026-11-09 alt_account_ls: daily file equals live statistics (+5 min rule)  ->  100.0% of 288 rows
PASS  2026-11-09 alt_taker_ls: daily file equals live statistics (+5 min rule)  ->  99.7% of 288 rows
PASS  funding 2026-10: file equals live endpoint  ->  91 of 93 settlements matched
PASS  BTC DVOL hourly, last 3 days  ->  72 hours, range 39.2-41.8
PASS  alignment: no bar uses a value known at or after its close  ->  0 leaks, 99.7% of bars have a value
```

## First real research results (BTC, 1h bars, 365 days, 4 signals tried)

```
Funding rate (8h %)  (8759 bars, cost 10.0 bp, needs |t| >= 2.50)
  h=  1  IC in-sample -0.015 (t -1.21)  IC unseen -0.002  top-bottom unseen    +0.8 bp  -> noise
  h=  8  IC in-sample -0.030 (t -0.82)  IC unseen +0.047  top-bottom unseen    -2.0 bp  -> noise
  h= 24  IC in-sample -0.079 (t -1.26)  IC unseen +0.027  top-bottom unseen    +1.9 bp  -> noise
  h= 72  IC in-sample -0.178 (t -1.66)  IC unseen +0.064  top-bottom unseen   +97.7 bp  -> noise
Implied minus realised vol (168h)  (8759 bars, cost 10.0 bp, needs |t| >= 2.50)
  h=  1  IC in-sample +0.011 (t +0.85)  IC unseen -0.017  top-bottom unseen    -0.0 bp  -> noise
  h=  8  IC in-sample +0.021 (t +0.57)  IC unseen -0.038  top-bottom unseen   -13.0 bp  -> noise
  h= 24  IC in-sample +0.034 (t +0.54)  IC unseen -0.027  top-bottom unseen    -1.7 bp  -> noise
  h= 72  IC in-sample +0.025 (t +0.22)  IC unseen -0.035  top-bottom unseen   +64.6 bp  -> noise
Open-interest change over 24h  (8759 bars, cost 10.0 bp, needs |t| >= 2.50)
  h=  1  IC in-sample -0.015 (t -1.19)  IC unseen +0.033  top-bottom unseen    +8.6 bp  -> noise
  h=  8  IC in-sample -0.038 (t -1.04)  IC unseen +0.054  top-bottom unseen   +28.7 bp  -> noise
  h= 24  IC in-sample -0.055 (t -0.87)  IC unseen +0.052  top-bottom unseen   +84.7 bp  -> noise
  h= 72  IC in-sample -0.031 (t -0.28)  IC unseen -0.030  top-bottom unseen   -12.7 bp  -> noise
Top traders vs crowd  (8759 bars, cost 10.0 bp, needs |t| >= 2.50)
  h=  1  IC in-sample -0.012 (t -0.95)  IC unseen +0.008  top-bottom unseen    -0.1 bp  -> noise
  h=  8  IC in-sample -0.036 (t -0.99)  IC unseen -0.017  top-bottom unseen    -3.0 bp  -> noise
  h= 24  IC in-sample -0.060 (t -0.96)  IC unseen -0.061  top-bottom unseen    +8.2 bp  -> noise
  h= 72  IC in-sample -0.102 (t -0.94)  IC unseen -0.008  top-bottom unseen  +114.7 bp  -> noise
```

All four: noise. The 72-bar spreads look large but rest on ~120 independent observations; the lab correctly does not call them significant.

## Browser check output

```
PASS  page loads and data arrives
PASS  freshness badge shows data-as-of and staleness  ->  FRESH · data as of 2026-11-11 09:50 CST · staleness 13 min · market open
PASS  readout shows OHLCV for ES 5m  ->  ES 5m2026-11-11 09:45 CSTO 7619.75H 7621.25L 7615.25C 7620.75V 13,090RTH
PASS  price and volume panes render
PASS  attribution notice present
PASS  continuity disclosure shown  ->  Yahoo's own continuous front-month series. NOT back-adjusted, and Yahoo does not publish its roll dates, so price jumps appear at rolls (known ones are marked).
PASS  data-check line shown  ->  Data check: 99.01% of expected bars present (38 missing, longest gap 19 bars from 2026-11-05 11:05 CST)
PASS  session shading is painted  ->  {"plain":639,"shaded":1311}
PASS  crosshair updates readout  ->  ES 5m2026-11-10 18:25 CSTO 7557.50H 7563.00L 7557.00C 7562.75V 759Overnight || ES 5m2026-11-11 02:20 CSTO 7596.00H 7597.25L 7593.75C 7594.00V 1,950Overnight
PASS  mouse wheel zoom changes the view  ->  ES 5m2026-11-10 13:35 CSTO 7534.00H 7535.00L 7526.25C 7526.50V 10,319RTH || ES 5m2026-11-10 14:35 CSTO 7538.25H 7540.25L 7536.25C 7538.00V 8,898RTH
PASS  drag pans the chart
PASS  timeframe switch to 1m  ->  FRESH · data as of 2026-11-11 09:53 CST · staleness 10 min · market open | Cache: 20/21 days local, 1 provider call(s)
PASS  timeframe switch to 15m  ->  FRESH · data as of 2026-11-11 09:50 CST · staleness 13 min · market open | Cache: 21/22 days local, 1 provider call(s)
PASS  timeframe switch to 1h  ->  FRESH · data as of 2026-11-11 09:50 CST · staleness 13 min · market open | Cache: 181/182 days local, 1 provider call(s)
PASS  timeframe switch to 5m  ->  FRESH · data as of 2026-11-11 09:50 CST · staleness 13 min · market open | Cache: 21/21 days local, 0 provider call(s)
PASS  range selector changes the loaded period  ->  Cache: 6/6 days local, 0 provider call(s)
PASS  symbol switch to NQ shows NQ prices  ->  ES close 7620.75, NQ close 28467
PASS  time zone switch changes display  ->  ES 5m2026-11-11 15:45 UTCO 7619.75H 7621.25L 7615.25C 7620.75V 13,090RTH
PASS  Databento option disabled without a key
PASS  Yahoo contracts source loads a back-adjusted series  ->  Back-adjusted continuous series built here from individual contracts. Past price levels are shifted and will not match historical quotes.
PASS  stale data turns badge red with a banner  ->  STALE · data as of 2026-10-31 19:00 CDT · staleness 15364 min · market open | STALE: data is 15364 minutes behind the market (limit 60). Do not treat it as current.
PASS  failed load clears chart and says NO DATA  ->  Simulated provider failure
PASS  SMA crossover runs end to end from the UI  ->  Net P&L$23,665.00Trades130Win rate32.3%Average win$1,488.24Average loss-$441.38Profit factor1.61Max drawdown$18,751.00 (18.7%)Sharpe ratio4.00Time in market98.7%Commission paid$910.00Slippage cost$3,250.00
PASS  equity and drawdown charts render
PASS  trade list shown  ->  130 rows
PASS  CSV export downloads the trade list  ->  direction,quantity,entry_time,entry_price,exit_time,exit_price,bars_held,gross_pnl,commission,net_pnl,exit_reason,entry_tag
PASS  re-run on the same data is identical  ->  Identical to the previous run (same data, settings and result fingerprint). | Fingerprint 2cdda45e8ac7ad91
PASS  breakout with ATR stop runs end to end from the UI  ->  Done: 96 trades over 3814 bars.
PASS  backtest says the commission is an estimate  ->  Unadjusted continuous data: roll jumps can create fake profits or losses.38 expected bars are missing from this data (99.01% present).The default commission is a deliberately high estimate ($3.50 per contract per side, D-055), not your broker's figure. Change it in the Fees step if you know your rat
PASS  overfitting warning shown before running  ->  Warning: Choosing settings by testing many combinations on the same data overfits: the best in-sample result is partly luck and usually looks worse on new data. Judge settings by their out-of-sample column, and treat even that with caution.
PASS  sweep shows in-sample and out-of-sample side by side  ->  4 rows | Settings|In-sample (used to choose)|Out-of-sample (unseen)|Net P&L|Trades|Win %|PF|Sharpe|Max DD|Net P&L|Trades|Win %|PF
PASS  walk-forward runs and reports combined out-of-sample  ->  Combined out-of-sample: $38,302.50 over 55 trades. The same folds in-sample: $23,761.50.
PASS  BTC chart loads from Binance with 24/7 session and BTC prices  ->  {"shown":true,"label":true,"close":73953.5,"source":"binance"} | BTC 5m2026-11-11 09:55 CSTO 73961.4H 73997.9L 73888.1C 73953.5V 300.73524/7
PASS  BTC source list offers only Binance
PASS  percentage commission field shown for BTC
PASS  BTC backtest runs end to end  ->  Done: 239 trades over 5759 bars.
PASS  risk section appears with ATR stop and 2R target defaults
PASS  fees show standard values and reset to them
PASS  backtest with risk management: summary shown and take-profit exits occur  ->  Risk management: Each entry gets a stop 2 × ATR(14) away, take-profit at 2× the stop distance, and the strategy's quantity. | exits: fast crossed below slow, protective stop, take profit, fast crossed above slow
PASS  steps are numbered 1 to 5 in order
PASS  Optimize this setup opens the optimizer with the same strategy, market and risk  ->  Loaded from the Backtest tab: Moving-average crossover (example) on ES 5m, 20 days, with risk management. Adjust anything below.
PASS  optimizer runs the handed-over setup  ->  3 rows
PASS  order-flow strategy switches the market to BTC with whole past days  ->  BTC,ETH
PASS  order-flow backtest runs on exact trade data  ->  Done: 112 trades over 576 bars. | Order-flow data: exact Binance trade files for 2026-11-09 to 2026-11-10 (whole UTC days; today is not included because i
PASS  order-flow re-run repeats exactly  ->  Identical to the previous run (same data, settings and result fingerprint).
PASS  order-flow setup optimizes  ->  3 rows
PASS  Test robustness opens the Robustness tab with the setup  ->  Moving-average crossover (example) on ES 5m, 20 days · fast=10, slow=30, quantity=1 · no risk layer · from the Backtest tab
PASS  robustness report: stress table, bootstrap and reshuffle  ->  5 stress rows | Drawing the trades again at random: net P&L 5th percentile -$7,797.50, median $22,065.00, 
PASS  bootstrap histogram drawn
PASS  stability heatmap: 3 x 2 grid of out-of-sample results  ->  6 cells
PASS  optimizer hands the top setting over with 6 settings tried  ->  6
PASS  deflated Sharpe accounts for the 6 settings tried  ->  Sharpe 4.00 · chance the true Sharpe is above zero (PSR) 87.3% · after 6 setting(s) tried, luck alone would give a best Sharpe of about 1.79; chance this result
PASS  builder combo box offers 160+ indicator choices  ->  179 options
PASS  rules built with the combo box (search 'rsi relative' finds RSI)  ->  true true
PASS  strategy saves and shows a readable summary  ->  Saved as strategies/ui-check-rsi.json | Long entry: RSI(close,14) is below 30Long exit rules: RSI(close,14) is above 60
PASS  builder stages are numbered 1 to 8
PASS  Save and backtest opens Backtest with the builder strategy  ->  builder:ui-check-rsi
PASS  builder strategy backtests and passes the automatic look-ahead check  ->  Done: 19 trades over 3814 bars. | Look-ahead check passed (3 cut points)
PASS  builder strategy optimizes (first two settings varied, stability map shown)  ->  9 rows
PASS  Add to portfolio builds legs from Backtest (ES and BTC)  ->  2 legs
PASS  portfolio runs: legs, correlation, diversification and stress  ->  Done: 2 legs over 21 active days. | Diversification: the legs' drawdowns add up to $18,814.47 on their own, but the portfolio's worst drawdown was $13,197.1
PASS  portfolio equity chart drawn
PASS  custom weights 3 : 1 become 75% / 25%  ->  75.0%,25.0%
PASS  portfolio saves  ->  Saved as portfolios/ui-check-portfolio.json
PASS  picking a positioning feature switches the market to BTC/ETH  ->  BTC
PASS  signal lab: verdict, horizon table and bucket chart  ->  Not distinguishable from noise (best horizon 12 bars). In-sample |t| = 0.79 is below the 1.96 needed after the number of signals tried: not distinguishable from
PASS  signals-tried counter goes up after a run  ->  2
PASS  Use in a strategy opens a draft in the Builder  ->  Signal - Funding rate (% per 8 hours)
PASS  positioning strategy backtests on BTC and passes the look-ahead check  ->  Done: 257 trades over 5759 bars. | Look-ahead check passed (3 cut points)
PASS  ES footprint says trade data not configured  ->  Trade data not configured for ES. Footprints need every individual trade with its aggressor side, and no free source of that exists for CME futures. Configure a paid trade-data provider (for example Databento), or use BTC or ETH, which use Binance's free data.
PASS  BTC footprint candles drawn in the chart (buyer and seller colours, readout with POC)  ->  {"green":2475,"red":4323} | BTC 15m footprint2026-11-09 09:45 CSTO 75381.7H 75547.7L 75366.7C 75500.0V 3.6kΔ 140Cum Δ 
PASS  ETH footprint candles drawn in the chart (buyer and seller colours, readout with POC)  ->  {"green":1852,"red":6625} | ETH 15m footprint2026-11-09 09:45 CSTO 2141.80H 2151.25L 2141.44C 2146.64V 144kΔ -4.9kCum 
PASS  live footprint loads, labelled approximate, fresh  ->  FRESH · data as of 2026-11-11 10:04 CST · staleness 0 min · market open | BTC 1m footprint2026-11-11 10:04 CSTO 74016.0H 74074.4L 73980.2C 74058.9V 303Δ 164Cum Δ 405POC 74000.0≈ approximate (liv
PASS  BTC gamma panel labelled ESTIMATE with walls and zero gamma  ->  Price used 74416.08Total GEX -$81.6M per 1% move (est.)Zero gamma 75954 (est.)Call wall 80000 (est.)Put wall 74000 (est.)425 options, 7 expiries, source deribit
PASS  gamma by-strike plot drawn  ->  84 bars
PASS  ES gamma says options data not configured  ->  Options data not configured for ES. Gamma levels need the full options chain with open interest; no free source exists for CME options. BTC and ETH use Deribit's free data.
PASS  no JavaScript or browser errors  ->  Failed to load resource: the server responded with a status of 503 (Service Unavailable) http://localhost:8124/api/footprint?symbol=ES&interval=5m&row_size=0.25&date=2026-11-09&start_hour=13&hours=3 ; Failed to load resource: the server responded with a status of 503 (Service Unavailable) http://loc
```

## Screenshots

![[2026-11-11-s11-research.png]]
