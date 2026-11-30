---
tags: [verification]
date: 2026-11-30
---

# 2026-11-30 S17 Verification

Up: [[Index]] · Session: [[2026-11-30 S17 Browser engine]] · Phase: [[Phase 12 - Browser Engine]]

> **In plain words:** the whole app was run inside a real browser with the Python engine in the page: every tab, the new coin search, the consent notice and the legal pages work; the same tests pass in normal Python and in the browser's Python. Four bugs the new checks found were fixed first.

| Check | Result |
|---|---|
| `python run.py test` (scratch home) | 575 Python tests passed; TypeScript clean; 79 frontend tests passed; Academy notes, legal text notes and licence list up to date |
| Python suite **inside Pyodide**: `node scripts/pyodide_tests.mjs` (new, same files) | 574 passed, 1 skipped (`test_fileio` thread stress test: no threads in the browser) |
| `scripts/ui_check.mjs` against the built site (scratch copy, port 8124, new browser profile) | **120 PASS, 0 FAIL**, no browser errors |
| Start-up (headless Edge, first visit) | Engine ready and the notice shown after about 12 s; 522 markets after confirming; BTC 5m FRESH after about 15 s |
| Contacted hosts (DevTools network log) | Before the notice: only the site. After: only the site, `fapi.binance.com`, `data.binance.vision`, `www.deribit.com` (matches the CSP and the privacy policy) |

## Fixed before the final run

The first two runs of the new check failed 4 and then 2 checks; each failure was investigated:

- "picking ETH shows ETH's own prices": the chart showed the previous coin's prices under the new name while loading ([[F-066 A slow load left the previous coin's prices under the new coin's name|F-066]]), plus a timing issue in the check itself (it now waits for the option and for the selection to change).
- "clearing site data removes the engine's database": [[F-067 Clearing site data could not delete the engine's database|F-067]].
- "no browser errors" (`Value is null` after 4h → 1D): [[F-068 Crypto daily bars were a day early and the forming day counted as complete|F-068]]; two new tests failed before the fix and pass after.
- "commission is an estimate": that warning exists only for CME costs; replaced by a check that crypto shows Binance's standard 0.05 %.

## Screenshots

![[2026-11-30-s17-first-visit.png]]
![[2026-11-30-s17-ticker-search.png]]
![[2026-11-30-s17-chart-sol.png]]
![[2026-11-30-s17-backtest.png]]
![[2026-11-30-s17-footprint.png]]

## Not verified

- The real Vercel deployment (needs the owner's Vercel account; see [[Needs Owner]]). The site was served by `python run.py`, which sends the same files and security headers.
- Browsers other than Edge (Chromium); Firefox and Safari support WebAssembly and module workers but were not run.
- Phones and slow connections; visitors in countries where Binance is blocked.

## ui_check.mjs results

```
PASS  engine start-up banner shown  ->  Starting the research engine in your browserDownloading the Python runtime (first visit only). The first visit downloads about 33 MB once; later visits start from the browser's cache.
PASS  first-visit notice: education only, high risk, hypothetical results, runs in your browser  ->  Before you startResearch and education only. Nothing here is investment advice or a recommendation to buy or sell anything.High risk. Crypto and leveraged perpe
PASS  nothing is requested from third parties before the notice is confirmed  ->  127.0.0.1:8124
PASS  first-visit notice closes when confirmed
PASS  market data arrives after confirming  ->  FRESH · data as of 2026-11-30 01:35 CST · staleness 5 min · market open
PASS  freshness badge shows data-as-of and staleness  ->  FRESH · data as of 2026-11-30 01:35 CST · staleness 5 min · market open
PASS  readout shows OHLCV for BTC 5m, 24/7  ->  BTC 5m2026-11-30 01:30 CSTO 59867.0H 59875.2L 59705.2C 59710.3V 932.01124/7
PASS  price and volume panes render
PASS  chart credits its data source (Binance)  ->  Market data: Binance Vision / Binance, CC BY-NC-SA 4.0, loaded by your browser for your own use · sources
PASS  attribution notice present
PASS  continuity disclosure shown  ->  Perpetual contract: one never-expiring instrument, so there are no rolls and no adjustment.
PASS  data-check line shown  ->  Data check: 100% of expected bars present (0 missing)
PASS  no session shading on an always-open market  ->  {"plain":1817,"shaded":0}
PASS  timeframes 1m to 1D offered  ->  1m,5m,15m,30m,1h,2h,4h,1D
PASS  BTC 4h chart loads  ->  BTC 4h2026-11-29 22:00 CSTO 60412.0H 60612.0L 59705.2C 59710.3V 16,225.48624/7PROVISIONAL: still forming, built from completed 5m bars
PASS  BTC 1D chart loads  ->  BTC 1dTrade date 2026-11-30O 59983.7H 60631.5L 59619.2C 59710.3V 44,550.682Trading dayPROVISIONAL: still forming, built from completed 5m bars
PASS  crosshair updates readout  ->  BTC 5m2026-11-29 09:20 CSTO 59921.9H 59978.3L 59902.8C 59912.3V 332.80224/7 || BTC 5m2026-11-29 17:35 CSTO 59788.7H 59899.9L 59661.5C 59857.1V 1,442.64424/7
PASS  mouse wheel zoom changes the view  ->  BTC 5m2026-11-29 05:10 CSTO 58668.4H 58673.7L 58638.5C 58658.3V 278.41924/7 || BTC 5m2026-11-29 06:20 CSTO 58951.0H 58959.8L 58738.6C 58811.1V 1,214.11524/7
PASS  drag pans the chart
PASS  timeframe switch to 1m  ->  FRESH · data as of 2026-11-30 01:39 CST · staleness 1 min · market open | Cache: 0/21 days local, 1 provider call(s)
PASS  timeframe switch to 15m  ->  FRESH · data as of 2026-11-30 01:35 CST · staleness 5 min · market open | Cache: 1/22 days local, 1 provider call(s)
PASS  timeframe switch to 1h  ->  FRESH · data as of 2026-11-30 01:35 CST · staleness 5 min · market open | Cache: 182/182 days local, 0 provider call(s)
PASS  timeframe switch to 5m  ->  FRESH · data as of 2026-11-30 01:35 CST · staleness 5 min · market open | Cache: 21/21 days local, 0 provider call(s)
PASS  range selector changes the loaded period  ->  Cache: 6/6 days local, 0 provider call(s)
PASS  ticker search: an empty box lists the most followed coins  ->  BTC,ETH,XRP
PASS  ticker search: the footer counts every Binance perpetual  ->  nMemeTRXTronLayer-1ADACardanoLayer-1522 perpetual futures on Binance · ↑ ↓ Enter
PASS  ticker search: 'sol' puts SOL first and shows related coins  ->  SOL,SOLV,RAYSOL,RESOLV,ETH,BNB,TRX,ADA
PASS  ticker search: a coin's name finds it too ('dogecoin' -> DOGE)
PASS  ticker search: a category lists its coins  ->  40 coins
PASS  ticker search: no match lists nothing and says so  ->  MatchesNo coin matches "zzzzqx". Try a ticker (sol) or a name (solana).522 perpe
PASS  picking ETH shows ETH's own prices  ->  BTC 59710.3, ETH 1661.54
PASS  a coin from Binance's market list (SOL, not in contracts.toml) charts  ->  SOL 5m2026-11-30 01:35 CSTO 71.72H 71.73L 71.48C 71.58V 123,385.5524/7
PASS  Enter picks the highlighted coin  ->  BTC 5m2026-11-30 01:30 CSTO 59867.0H 59875.2L 59705.2C 59710.3V 932.01124/7
PASS  time zone switch changes display  ->  BTC 5m2026-11-30 07:30 UTCO 59867.0H 59875.2L 59705.2C 59710.3V 932.01124/7
PASS  source list offers only Binance  ->  binance
PASS  stale data turns badge red with a banner  ->  STALE · data as of 2026-10-31 19:00 CDT · staleness 42221 min · market open | STALE: data is 42221 minutes behind the market (limit 60). Do not treat it as current.
PASS  failed load clears chart and says NO DATA  ->  Simulated provider failure
PASS  SMA crossover runs end to end from the UI  ->  Net P&L-$21,797.77Trades236Win rate24.6%Average win$599.16Average loss-$317.69Profit factor0.61Max drawdown$22,759.65 (22.8%)Sharpe ratio-10.06Time in market99.1%Commission paid$15,035.17Slippage cost$47.20
PASS  backtest results carry the hypothetical-results notice
PASS  equity and drawdown charts render
PASS  trade list shown  ->  236 rows
PASS  CSV export downloads the trade list as a file  ->  direction,quantity,entry_time,entry_price,exit_time,exit_price,bars_held,gross_pnl,commission,net_pnl,exit_reason,entry_tag
PASS  re-run on the same data is identical  ->  Identical to the previous run (same data, settings and result fingerprint). | Fingerprint 506ff22097968911
PASS  breakout with ATR stop runs end to end from the UI  ->  Done: 141 trades over 5759 bars.
PASS  crypto commission is a percentage, Binance's standard 0.05 %  ->  0.05
PASS  overfitting warning shown before running  ->  Warning: Choosing settings by testing many combinations on the same data overfits: the best in-sample result is partly luck and usually looks worse on new data. Judge settings by their out-of-sample column, and treat even that with caution.
PASS  sweep shows in-sample and out-of-sample side by side  ->  4 rows | Settings|In-sample (used to choose)|Out-of-sample (unseen)|Net P&L|Trades|Win %|PF|Sharpe|Max DD|Net P&L|Trades|Win %|PF
PASS  walk-forward runs and reports combined out-of-sample  ->  Combined out-of-sample: -$1,221.51 over 93 trades. The same folds in-sample: -$22,643.76.
PASS  Backtest starts on BTC  ->  BTC
PASS  percentage commission field shown for ETH
PASS  ETH backtest runs end to end  ->  Done: 238 trades over 5759 bars.
PASS  risk section appears with ATR stop and 2R target defaults
PASS  fees show standard values and reset to them  ->  1
PASS  backtest with risk management: summary shown and take-profit exits occur  ->  Risk management: Each entry gets a stop 2 × ATR(14) away, take-profit at 2× the stop distance, and the strategy's quantity. | exits: fast crossed below slow, fast crossed above slow, protective stop, take profit
PASS  steps are numbered 1 to 5 in order
PASS  Optimize this setup opens the optimizer with the same strategy, market and risk  ->  Loaded from the Backtest tab: Moving-average crossover (example) on BTC 5m, 20 days, with risk management. Adjust anything below.
PASS  optimizer runs the handed-over setup  ->  3 rows
PASS  order-flow strategy keeps BTC and switches to whole past days  ->  BTC
PASS  order-flow backtest runs on exact trade data  ->  Done: 84 trades over 576 bars. | Order-flow data: exact Binance trade files for 2026-11-28 to 2026-11-29 (whole UTC days; today is not included because i
PASS  order-flow re-run repeats exactly  ->  Identical to the previous run (same data, settings and result fingerprint).
PASS  order-flow setup optimizes  ->  3 rows
PASS  Test robustness opens the Robustness tab with the setup  ->  Moving-average crossover (example) on BTC 5m, 20 days · fast=10, slow=30, quantity=1 · no risk layer · from the Backtest tab
PASS  robustness report: stress table, bootstrap and reshuffle  ->  5 stress rows | Drawing the trades again at random: net P&L 5th percentile -$35,835.43, median -$21,909.26
PASS  bootstrap histogram drawn
PASS  stability heatmap: 3 x 2 grid of out-of-sample results  ->  6 cells
PASS  optimizer hands the top setting over with 6 settings tried  ->  6
PASS  deflated Sharpe accounts for the 6 settings tried  ->  Sharpe -4.45 · chance the true Sharpe is above zero (PSR) 12.8% · after 6 setting(s) tried, luck alone would give a best Sharpe of about 2.56; chance this resul
PASS  builder combo box offers 160+ indicator choices  ->  179 options
PASS  rules built with the combo box (search 'rsi relative' finds RSI)  ->  true true
PASS  strategy saves and shows a readable summary  ->  Saved as strategies/ui-check-rsi.json | Long entry: RSI(close,14) is below 30Long exit rules: RSI(close,14) is above 60
PASS  builder stages are numbered 1 to 8
PASS  Save and backtest opens Backtest with the builder strategy  ->  builder:ui-check-rsi
PASS  builder strategy backtests and passes the automatic look-ahead check  ->  Done: 33 trades over 5759 bars. | Look-ahead check passed (3 cut points)
PASS  builder strategy optimizes (first two settings varied, stability map shown)  ->  9 rows
PASS  Add to portfolio builds legs from Backtest (BTC and ETH)  ->  2 legs
PASS  portfolio runs: legs, correlation, diversification and stress  ->  Done: 2 legs over 21 active days. | Diversification: the legs' drawdowns add up to $11,735.48 on their own, but the portfolio's worst drawdown was $11,735.4
PASS  portfolio equity chart drawn
PASS  custom weights 3 : 1 become 75% / 25%  ->  75.0%,25.0%
PASS  portfolio saves  ->  Saved as portfolios/ui-check-portfolio.json
PASS  picking a positioning feature keeps a coin with positioning data  ->  BTC
PASS  signal lab: verdict, horizon table and bucket chart  ->  Not distinguishable from noise (best horizon 12 bars). In-sample |t| = 1.35 is below the 1.96 needed after the number of signals tried: not distinguishable from
PASS  signals-tried counter goes up after a run  ->  2
PASS  Use in a strategy opens a draft in the Builder  ->  Signal - Funding rate (% per 8 hours)
PASS  positioning strategy backtests on BTC and passes the look-ahead check  ->  Done: 134 trades over 5759 bars. | Look-ahead check passed (3 cut points)
PASS  BTC footprint candles drawn in the chart (buyer and seller colours, readout with POC)  ->  {"green":4524,"red":4551} | BTC 15m footprint2026-11-28 09:45 CSTO 59279.9H 59548.3L 59279.9C 59465.4V 2.8kΔ 614Cum Δ 
PASS  ETH footprint candles drawn in the chart (buyer and seller colours, readout with POC)  ->  {"green":7024,"red":7939} | ETH 15m footprint2026-11-28 09:45 CSTO 1645.41H 1652.46L 1645.41C 1650.23V 34kΔ 9.5kCum Δ 
PASS  live footprint loads, labelled approximate, fresh  ->  FRESH · data as of 2026-11-30 01:42 CST · staleness 0 min · market open | BTC 1m footprint2026-11-30 01:42 CSTO 59583.9H 59595.0L 59583.9C 59589.1V 22.4Δ 9.38Cum Δ 16.7POC 59580.0≈ approximate (
PASS  24-hour live footprint loads at once and reports background loading  ->  Loading older trades in the background: 18 of 25 hours ready · about 14 min left. The chart fills in automatically; Binance's live feed is slow, and each hour i
PASS  BTC gamma panel labelled ESTIMATE with walls and zero gamma  ->  Price used 59936.18Total GEX -$96.1M per 1% move (est.)Zero gamma 63594 (est.)Call wall 60000 (est.)Put wall 60000 (est.)487 options, 10 expiries, source deribi
PASS  gamma by-strike plot drawn  ->  72 bars
PASS  SOL gamma explains that options data exists only for BTC and ETH  ->  Options data not configured for SOL. Gamma levels need the full options chain with open interest; no free source exists for CME options. BTC and ETH use Deribit's free data.
PASS  appearance page: 5 layouts, 6 themes, 14 colour pickers  ->  5 / 6 / 14
PASS  Top tabs layout: sections move into the top bar, no ribbon
PASS  Wide sidebar layout shows names and descriptions  ->  220 px
PASS  light theme applies to the page  ->  #f6f5f1 | rgb(246, 245, 241)
PASS  charts follow the theme (light chart background)  ->  [255,255,255]
PASS  a custom colour applies everywhere  ->  #ff00ff
PASS  saved portfolio is still there after a reload (engine storage in IndexedDB)  ->  {"portfolios":[{"slug":"ui-check-portfolio","name":"UI check portfolio","legs":2}],"folder":"/data/portfolios"}
PASS  layout and colours are remembered after a reload
PASS  restore all defaults  ->  #f0b90b ribbon
PASS  Academy: cap tab sits right above the settings gear, 40+ lessons on the home page  ->  42 lessons
PASS  Academy: five required phases first, then electives by relevance
PASS  Academy: a lesson opens with steps, a diagram and step navigation
PASS  Academy: Show on the chart opens the chart with a guide card reading real numbers  ->  On this chart, right nowThe highlighted 5m candle (2026-11-30 01:20 CST) opened at 59938.1 and closed at 59834.8: a red (falling) candle, be
PASS  Academy: the demonstration draws on the chart and is removed when the guide closes  ->  367 vs 0 highlight pixels
PASS  Academy: a tour opens its tab and outlines the element
PASS  Academy: the quiz scores and marks the lesson done  ->  1 of 3 right.Lesson marked as done; read the explanations above for the ones you missed.Try againNext lesson ▸
PASS  Academy: progress is shown on the home page
PASS  Academy: progress can be reset
PASS  Legal: scales tab sits right above the Academy cap, 11 texts  ->  11
PASS  Legal: new logo (three candles) in the ribbon and as the tab icon
PASS  Legal: imprint marks missing details; the reminder shows on the owner's own computer  ->  Shown only on your own computer: the imprint and privacy policy are missing your name, postal addres
PASS  Legal: footer link opens the privacy policy
PASS  Legal: licence list with the TradingView notice  ->  70 packages
PASS  security headers on the page  ->  ["default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:; connect-src 'self' https://fapi.binance.com https://data.binance.vision https://www.deribit.com; worker-src 'self'; object-src 'none'; base-uri 'self'; frame-anc
PASS  the page and engine contact only the site, Binance and Deribit (privacy policy, CSP)  ->  127.0.0.1:8124
PASS  Legal: clearing the site's browser storage removes every key and the engine's database
PASS  first-visit notice returns after the storage was cleared
PASS  markets load again after confirming
PASS  no JavaScript or browser errors
```
