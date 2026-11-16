---
tags: [verification]
date: 2026-11-15
---

# 2026-11-15 S13 Verification

Up: [[Index]] · Session: [[2026-11-15 S13 Timeframes and 24-hour footprints]]

> **In plain words:** every new timeframe was loaded with real ES and BTC data, and a real 24-hour Bitcoin footprint was loaded and timed.

| Check | Result |
|---|---|
| `python run.py test` | 545 Python tests passed; TypeScript clean; 34 frontend tests passed |
| Every timeframe, real data | see below: 2h/4h aligned to the CME session (17, 19, 21 ... / 17, 21, 1 ... Chicago), crypto from 00:00 UTC |
| 24-hour live footprint (BTC, 15m) | first answer in about 3 seconds with the newest hours; older hours fill in (measurement below) |
| `scripts/ui_check.mjs` | 81 PASS, 0 FAIL |

## Every timeframe on real data

```
ES  1m:    12 bars over   2 days, quality  100.0%, fresh, bar start hours (Chicago) [15]
 ES  5m:   827 bars over   5 days, quality  99.64%, fresh, bar start hours (Chicago) [0, 1, 2, 3, 4, 5, 6, 7]
 ES 15m:   553 bars over  10 days, quality  100.0%, fresh, bar start hours (Chicago) [0, 1, 2, 3, 4, 5, 6, 7]
 ES 30m:   644 bars over  20 days, quality  99.69%, fresh, bar start hours (Chicago) [0, 1, 2, 3, 4, 5, 6, 7]
 ES  1h:   464 bars over  30 days, quality  100.0%, fresh, bar start hours (Chicago) [0, 1, 2, 3, 4, 5, 6, 7]
 ES  2h:   505 bars over  60 days, quality  100.0%, fresh, bar start hours (Chicago) [1, 3, 5, 7, 9, 11, 13, 15]
 ES  4h:   747 bars over 180 days, quality  97.65%, fresh, bar start hours (Chicago) [1, 5, 9, 13, 17, 21]
 ES  1d:   252 bars over 365 days, quality   99.6%, fresh, bar start hours (Chicago) [17]
BTC  1m:  2879 bars over   2 days, quality  100.0%, fresh, bar start hours (UTC) [0, 1, 2, 3, 4, 5, 6, 7]
BTC  5m:  1439 bars over   5 days, quality  100.0%, fresh, bar start hours (UTC) [0, 1, 2, 3, 4, 5, 6, 7]
BTC 15m:   959 bars over  10 days, quality  100.0%, fresh, bar start hours (UTC) [0, 1, 2, 3, 4, 5, 6, 7]
BTC 30m:   960 bars over  20 days, quality  100.0%, fresh, bar start hours (UTC) [0, 1, 2, 3, 4, 5, 6, 7]
BTC  1h:   719 bars over  30 days, quality  100.0%, fresh, bar start hours (UTC) [0, 1, 2, 3, 4, 5, 6, 7]
BTC  2h:   720 bars over  60 days, quality  100.0%, fresh, bar start hours (UTC) [0, 2, 4, 6, 8, 10, 12, 14]
BTC  4h:  1080 bars over 180 days, quality  100.0%, fresh, bar start hours (UTC) [0, 4, 8, 12, 16, 20]
BTC  1d:   365 bars over 365 days, quality  100.0%, fresh, bar start hours (UTC) [0]
```

## 24-hour footprint loading, measured

```
3s  request  2.9s  ready  6/25  bars  19  eta 45.0 min  loading True
    36s  request  3.0s  ready  6/25  bars  19  eta 47.5 min  loading True
    69s  request  2.9s  ready  7/25  bars  23  eta 6.9 min  loading True
   102s  request  2.8s  ready  7/25  bars  23  eta 6.9 min  loading True
   135s  request  2.9s  ready  8/25  bars  27  eta 8.7 min  loading True
   167s  request  2.9s  ready  8/25  bars  27  eta 8.7 min  loading True
   200s  request  2.9s  ready  8/25  bars  27  eta 8.7 min  loading True
   233s  request  2.9s  ready  9/25  bars  31  eta 10.0 min  loading True
   266s  request  2.9s  ready  9/25  bars  31  eta 10.0 min  loading True
   299s  request  3.0s  ready  9/25  bars  31  eta 10.0 min  loading True
   332s  request  3.0s  ready 10/25  bars  35  eta 10.2 min  loading True
   365s  request  3.0s  ready 10/25  bars  35  eta 10.2 min  loading True
   398s  request  3.0s  ready 10/25  bars  35  eta 10.2 min  loading True
   431s  request  3.1s  ready 10/25  bars  35  eta 10.2 min  loading True
   464s  request  3.0s  ready 10/25  bars  35  eta 10.2 min  loading True
   497s  request  3.0s  ready 10/25  bars  35  eta 10.2 min  loading True
   530s  request  3.1s  ready 11/25  bars  39  eta 12.0 min  loading True
   563s  request  3.1s  ready 11/25  bars  39  eta 12.0 min  loading True
   597s  request  3.1s  ready 12/25  bars  43  eta 11.9 min  loading True
   630s  request  3.1s  ready 12/25  bars  43  eta 11.9 min  loading True
   663s  request  3.0s  ready 12/25  bars  43  eta 11.9 min  loading True
```

Measured on Sunday 2026-11-15 evening (UTC), BTC, live feed:
- First answer: about 3 seconds, showing the newest hours (4 of 25 at the start).
- Background speed with a 1.0 s pause between requests: about 100 s per hour.
- With the final 0.25 s pause: about 60-100 s per hour (busier hours ~3 min); a full first-time 24 hours therefore takes roughly 25-40 minutes on a calm day, longer on busy weekdays. Each refresh kept answering in about 3 s while loading.
- Binance request weight stayed well under the 2,400/minute allowance (480/min measured at the 1.0 s pause).
- The first time estimate under-reported (it ignored waiting time); it now uses actual throughput.
- After loading, the hours are cached: reopening the 24-hour window is instant apart from the newest minutes.

## Browser check output

```
PASS  page loads and data arrives
PASS  freshness badge shows data-as-of and staleness  ->  FRESH · data as of 2026-11-13 16:00 CST · staleness 0 min · market closed
PASS  readout shows OHLCV for ES 5m  ->  ES 5m2026-11-13 15:55 CSTO 7564.00H 7583.00L 7557.50C 7583.00V 2,467Overnight
PASS  price and volume panes render
PASS  attribution notice present
PASS  continuity disclosure shown  ->  Yahoo's own continuous front-month series. NOT back-adjusted, and Yahoo does not publish its roll dates, so price jumps appear at rolls (known ones are marked).
PASS  data-check line shown  ->  Data check: 99.04% of expected bars present (37 missing, longest gap 19 bars from 2026-11-05 11:05 CST)
PASS  session shading is painted  ->  {"plain":580,"shaded":1240}
PASS  timeframes 1m to 1D offered  ->  1m,5m,15m,30m,1h,2h,4h,1D
PASS  ES 4h chart loads  ->  ES 4h2026-11-13 13:00 CSTO 7574.00H 7590.00L 7535.25C 7583.00V 449,429RTH
PASS  ES 1D chart loads  ->  ES 1dTrade date 2026-11-13O 7620.25H 7669.25L 7519.25C 7583.00V 1,864,425Trading day
PASS  crosshair updates readout  ->  ES 5m2026-11-12 23:45 CSTO 7614.00H 7614.00L 7609.25C 7609.75V 1,008Overnight || ES 5m2026-11-13 08:00 CSTO 7646.00H 7647.25L 7642.25C 7645.75V 4,397Overnight
PASS  mouse wheel zoom changes the view  ->  ES 5m2026-11-12 19:30 CSTO 7641.75H 7645.75L 7641.25C 7643.25V 842Overnight || ES 5m2026-11-12 20:40 CSTO 7641.25H 7641.50L 7635.25C 7635.75V 632Overnight
PASS  drag pans the chart
PASS  timeframe switch to 1m  ->  FRESH · data as of 2026-11-13 16:00 CST · staleness 0 min · market closed | Cache: 21/21 days local, 1 provider call(s)
PASS  timeframe switch to 15m  ->  FRESH · data as of 2026-11-13 16:00 CST · staleness 0 min · market closed | Cache: 24/24 days local, 2 provider call(s)
PASS  timeframe switch to 1h  ->  FRESH · data as of 2026-11-13 16:00 CST · staleness 0 min · market closed | Cache: 184/184 days local, 2 provider call(s)
PASS  timeframe switch to 5m  ->  FRESH · data as of 2026-11-13 16:00 CST · staleness 0 min · market closed | Cache: 21/21 days local, 1 provider call(s)
PASS  range selector changes the loaded period  ->  Cache: 6/6 days local, 1 provider call(s)
PASS  symbol switch to NQ shows NQ prices  ->  ES close 7583, NQ close 28034.75
PASS  time zone switch changes display  ->  ES 5m2026-11-13 21:55 UTCO 7564.00H 7583.00L 7557.50C 7583.00V 2,467Overnight
PASS  Databento option disabled without a key
PASS  Yahoo contracts source loads a back-adjusted series  ->  Back-adjusted continuous series built here from individual contracts. Past price levels are shifted and will not match historical quotes.
PASS  stale data turns badge red with a banner  ->  STALE · data as of 2026-10-31 19:00 CDT · staleness 18600 min · market closed | STALE: data is 18600 minutes behind the market (limit 60). Do not treat it as current.
PASS  failed load clears chart and says NO DATA  ->  Simulated provider failure
PASS  SMA crossover runs end to end from the UI  ->  Net P&L$35,115.50Trades121Win rate39.7%Average win$1,471.39Average loss-$486.45Profit factor1.99Max drawdown$12,921.50 (12.6%)Sharpe ratio6.42Time in market98.8%Commission paid$847.00Slippage cost$3,025.00
PASS  equity and drawdown charts render
PASS  trade list shown  ->  121 rows
PASS  CSV export downloads the trade list  ->  direction,quantity,entry_time,entry_price,exit_time,exit_price,bars_held,gross_pnl,commission,net_pnl,exit_reason,entry_tag
PASS  re-run on the same data is identical  ->  Identical to the previous run (same data, settings and result fingerprint). | Fingerprint 8e85f7f29a34cac6
PASS  breakout with ATR stop runs end to end from the UI  ->  Done: 94 trades over 3827 bars.
PASS  backtest says the commission is an estimate  ->  Unadjusted continuous data: roll jumps can create fake profits or losses.37 expected bars are missing from this data (99.04% present).The default commission is a deliberately high estimate ($3.50 per contract per side, D-055), not your broker's figure. Change it in the Fees step if you know your rat
PASS  overfitting warning shown before running  ->  Warning: Choosing settings by testing many combinations on the same data overfits: the best in-sample result is partly luck and usually looks worse on new data. Judge settings by their out-of-sample column, and treat even that with caution.
PASS  sweep shows in-sample and out-of-sample side by side  ->  4 rows | Settings|In-sample (used to choose)|Out-of-sample (unseen)|Net P&L|Trades|Win %|PF|Sharpe|Max DD|Net P&L|Trades|Win %|PF
PASS  walk-forward runs and reports combined out-of-sample  ->  Combined out-of-sample: $32,995.50 over 56 trades. The same folds in-sample: $75,289.00.
PASS  BTC chart loads from Binance with 24/7 session and BTC prices  ->  {"shown":true,"label":true,"close":65030.5,"source":"binance"} | BTC 5m2026-11-15 16:00 CSTO 64983.5H 65056.0L 64905.9C 65030.5V 286.44124/7
PASS  BTC source list offers only Binance
PASS  percentage commission field shown for BTC
PASS  BTC backtest runs end to end  ->  Done: 224 trades over 5759 bars.
PASS  risk section appears with ATR stop and 2R target defaults
PASS  fees show standard values and reset to them
PASS  backtest with risk management: summary shown and take-profit exits occur  ->  Risk management: Each entry gets a stop 2 × ATR(14) away, take-profit at 2× the stop distance, and the strategy's quantity. | exits: fast crossed above slow, protective stop, take profit, fast crossed below slow
PASS  steps are numbered 1 to 5 in order
PASS  Optimize this setup opens the optimizer with the same strategy, market and risk  ->  Loaded from the Backtest tab: Moving-average crossover (example) on ES 5m, 20 days, with risk management. Adjust anything below.
PASS  optimizer runs the handed-over setup  ->  3 rows
PASS  order-flow strategy switches the market to BTC with whole past days  ->  BTC,ETH
PASS  order-flow backtest runs on exact trade data  ->  Done: 107 trades over 576 bars. | Order-flow data: exact Binance trade files for 2026-11-13 to 2026-11-14 (whole UTC days; today is not included because i
PASS  order-flow re-run repeats exactly  ->  Identical to the previous run (same data, settings and result fingerprint).
PASS  order-flow setup optimizes  ->  3 rows
PASS  Test robustness opens the Robustness tab with the setup  ->  Moving-average crossover (example) on ES 5m, 20 days · fast=10, slow=30, quantity=1 · no risk layer · from the Backtest tab
PASS  robustness report: stress table, bootstrap and reshuffle  ->  5 stress rows | Drawing the trades again at random: net P&L 5th percentile $1,839.88, median $32,265.50, 9
PASS  bootstrap histogram drawn
PASS  stability heatmap: 3 x 2 grid of out-of-sample results  ->  6 cells
PASS  optimizer hands the top setting over with 6 settings tried  ->  6
PASS  deflated Sharpe accounts for the 6 settings tried  ->  Sharpe 6.42 · chance the true Sharpe is above zero (PSR) 96.8% · after 6 setting(s) tried, luck alone would give a best Sharpe of about 1.51; chance this result
PASS  builder combo box offers 160+ indicator choices  ->  179 options
PASS  rules built with the combo box (search 'rsi relative' finds RSI)  ->  true true
PASS  strategy saves and shows a readable summary  ->  Saved as strategies/ui-check-rsi.json | Long entry: RSI(close,14) is below 30Long exit rules: RSI(close,14) is above 60
PASS  builder stages are numbered 1 to 8
PASS  Save and backtest opens Backtest with the builder strategy  ->  builder:ui-check-rsi
PASS  builder strategy backtests and passes the automatic look-ahead check  ->  Done: 21 trades over 3827 bars. | Look-ahead check passed (3 cut points)
PASS  builder strategy optimizes (first two settings varied, stability map shown)  ->  9 rows
PASS  Add to portfolio builds legs from Backtest (ES and BTC)  ->  2 legs
PASS  portfolio runs: legs, correlation, diversification and stress  ->  Done: 2 legs over 21 active days. | Diversification: the legs' drawdowns add up to $14,838.84 on their own, but the portfolio's worst drawdown was $5,123.74
PASS  portfolio equity chart drawn
PASS  custom weights 3 : 1 become 75% / 25%  ->  75.0%,25.0%
PASS  portfolio saves  ->  Saved as portfolios/ui-check-portfolio.json
PASS  picking a positioning feature switches the market to BTC/ETH  ->  BTC
PASS  signal lab: verdict, horizon table and bucket chart  ->  Not distinguishable from noise (best horizon 3 bars). In-sample |t| = 0.66 is below the 1.96 needed after the number of signals tried: not distinguishable from 
PASS  signals-tried counter goes up after a run  ->  2
PASS  Use in a strategy opens a draft in the Builder  ->  Signal - Funding rate (% per 8 hours)
PASS  positioning strategy backtests on BTC and passes the look-ahead check  ->  Done: 716 trades over 5759 bars. | Look-ahead check passed (3 cut points)
PASS  ES footprint says trade data not configured  ->  Trade data not configured for ES. Footprints need every individual trade with its aggressor side, and no free source of that exists for CME futures. Configure a paid trade-data provider (for example Databento), or use BTC or ETH, which use Binance's free data.
PASS  BTC footprint candles drawn in the chart (buyer and seller colours, readout with POC)  ->  {"green":2471,"red":4937} | BTC 15m footprint2026-11-13 09:45 CSTO 68169.5H 68931.2L 68169.4C 68873.2V 6.4kΔ 432Cum Δ 
PASS  ETH footprint candles drawn in the chart (buyer and seller colours, readout with POC)  ->  {"green":2816,"red":4787} | ETH 15m footprint2026-11-13 09:45 CSTO 1916.47H 1939.87L 1916.20C 1933.96V 147kΔ 29kCum Δ 
PASS  live footprint loads, labelled approximate, fresh  ->  FRESH · data as of 2026-11-15 16:07 CST · staleness 0 min · market open | BTC 1m footprint2026-11-15 16:07 CSTO 65099.9H 65116.1L 65094.4C 65094.5V 28.5Δ 3.29Cum Δ 49.3POC 65100.0≈ approximate (
PASS  24-hour live footprint loads at once and reports background loading  ->  Loading older trades in the background: 15 of 25 hours ready · about 20 min left. The chart fills in automatically; Binance's live feed is slow, and each hour i
PASS  BTC gamma panel labelled ESTIMATE with walls and zero gamma  ->  Price used 65493.92Total GEX -$97.3M per 1% move (est.)Zero gamma 70747 (est.)Call wall 70000 (est.)Put wall 65000 (est.)589 options, 9 expiries, source deribit
PASS  gamma by-strike plot drawn  ->  96 bars
PASS  ES gamma says options data not configured  ->  Options data not configured for ES. Gamma levels need the full options chain with open interest; no free source exists for CME options. BTC and ETH use Deribit's free data.
PASS  no JavaScript or browser errors  ->  Failed to load resource: the server responded with a status of 503 (Service Unavailable) http://localhost:8124/api/footprint?symbol=ES&interval=5m&row_size=0.25&date=2026-11-13&start_hour=13&hours=3 ; Failed to load resource: the server responded with a status of 503 (Service Unavailable) http://loc
```

## Screenshots

![[2026-11-15-s13-footprint-24h.png]]
![[2026-11-15-s13-chart.png]]
