---
tags: [verification, audit]
date: 2026-11-11
---

# 2026-11-11 Full Project Audit

Up: [[Index]] · Plain English: [[PE-S10 Session 10 story]]

> **In plain words:** the whole project was checked end to end, including whether the separate parts agree with each other. Seven problems were found and fixed; nothing is left failing.

Owner request: "go over the whole project, make sure everything works together and exactly how intended. Document the whole check, what things you find, and improvements you made."

All runs used a separate `TRADING_HOME` and port 8124; the owner's app on port 8000 was not touched. Branch `audit`, on top of `phase-8-portfolio`.

## 1. What was checked

| Area | How | Result |
|---|---|---|
| Unit and API tests | `python run.py test` | 483 Python passed; TypeScript clean; 29 frontend passed |
| Every feature on real data | new `scripts/system_check.py` against the running app | 22 PASS, 0 FAIL |
| Every tab in a real browser | `scripts/ui_check.mjs` (headless Edge) | 72 PASS, 0 FAIL |
| Same setup in every tab | tests/test_integration.py + system check: backtest, re-run, robustness, optimizer, one-leg portfolio | identical fingerprints, P&L and drawdown |
| Command line vs app | builder strategy on real ES data, pinned window | identical fingerprint `82006af9...`, re-run identical |
| Look-ahead safety | all 122 indicators, order-flow mirroring, negative controls, automatic check on builder backtests | all pass |
| Documentation | every D-/F- note listed in its index; no numbering gaps; README / CLAUDE.md / File Catalog compared with the real files; link check | complete after fixes |

## 2. What was found (all fixed)

| Label in code | Finding | Fix |
|---|---|---|
| A-01 | [[F-042 Builder risk settings depended on the button used\|F-042]] builder stops depended on which button opened the strategy | [[D-074 One rule for builder risk settings in every tab\|D-074]] |
| A-02 | [[F-043 Fingerprints changed without a version bump\|F-043]] fingerprint changed without a version bump | [[D-075 Engine version 1.3.0\|D-075]] |
| A-03 | [[F-044 Portfolio drawdown was understated\|F-044]] portfolio drawdown understated ($1,300 vs $4,103) | [[D-076 Portfolio drawdown measured on every bar\|D-076]] |
| A-04 | [[F-045 Drawdown sign differed between tabs\|F-045]] drawdown sign differed between tabs | [[D-077 Drawdowns are reported as positive amounts\|D-077]] |
| - | [[F-046 Command line differed from the app\|F-046]] command line used different code | [[D-078 The command line runs the app's own code\|D-078]] |
| - | [[F-047 Notes named CL and GC, which are not configured\|F-047]] wrong symbol names in notes | corrected |
| - | [[F-048 File Catalog missed everything since Phase 4\|F-048]] incomplete file catalog | completed |

## 3. Improvements made

- **One code path for every way of running a strategy** (tabs, portfolio, command line), so a result can be reproduced anywhere.
- **`scripts/system_check.py`**: one command checks the whole running app with real data, including cross-tab agreement. Run it after updates.
- **`tests/test_integration.py`**: permanent tests that the tabs and the command line agree, plus a builder strategy using order flow.
- **Risk forms show a builder strategy's own settings** when it is picked from a list.
- **Portfolio drawdown chart** shows each day's worst point.

## 4. What was checked and found working as intended

Data and freshness (ES and BTC fresh); footprints exact for a past day, "not configured" for ES; gamma labelled ESTIMATE with walls, "not configured" for ES, recorder status; strategy list with built-in, order-flow and builder strategies; backtest re-runs identical; optimizer in- and out-of-sample; robustness on the identical backtest; builder save / optimize / look-ahead check; order-flow backtest on exact trade files (window shifts back when yesterday is unpublished); portfolio weights and contributions add up; saving and deleting strategies and portfolios.

## 5. Known limits (unchanged, documented)

Fractional portfolio weights; inverse-volatility weights in-sample; no free CME trade or options data; Yahoo's unadjusted continuous series has roll jumps; builder rules cannot do arithmetic between indicators; 60-combination optimizer cap; every strategy here is an example or a hypothesis, not advice.

## System check output

```
PASS  health  ->  {'status': 'ok', 'version': '0.1.0'}
PASS  meta lists ES, NQ, YM, RTY, BTC, ETH
PASS  ES bars load with a freshness verdict  ->  548 bars, fresh
PASS  BTC bars load with a freshness verdict  ->  191 bars, fresh
PASS  strategy list: built-in, order-flow and builder examples  ->  7 strategies
PASS  ES backtest  ->  58 trades
PASS  re-run on the same data is identical
PASS  robustness runs on the identical backtest
PASS  one-leg portfolio equals the backtest  ->  net 38444.0 vs 38444.0, max DD 4410.0 vs 4410.0
PASS  optimizer: 4 combinations with in- and out-of-sample
PASS  builder catalogue  ->  122 indicators, 162 choices
PASS  example builder strategy: backtest with its own stop, look-ahead check passed  ->  54 trades, {'passed': True, 'cuts': [1144, 2097, 3051], 'problems': []}
PASS  builder: save a strategy  ->  {'filters': [], 'long_entry': ['EMA(close,9) crosses above EMA(close,21)'], 'short_entry': ['EMA(close,9) crosses below EMA(close,21)'], 'long_exit': [], 'short_exit': []}
PASS  builder: optimize two settings
PASS  order-flow backtest on exact Binance trades  ->  Order-flow data: exact Binance trade files for 2026-11-10 to 2026-11-10 (whole UTC days; today is not included because i
PASS  BTC footprint for a past day (exact)  ->  8 bars
PASS  ES footprint says trade data not configured
PASS  BTC gamma levels labelled ESTIMATE  ->  call wall 80000.0, put wall 72000.0, recording {'active': False, 'snapshots': 1, 'first': '2026-11-11T05:00Z', 'last': '2026-11-11T05:00Z'}
PASS  ES gamma says options data not configured
PASS  ES + BTC portfolio, 3 : 1 weights, contributions add up  ->  {'net_pnl': 27297.046424999975, 'return_pct': 27.297046424999976, 'max_drawdown': 4103.050449999995, 'max_drawdown_pct': 3.3340011160116605, 'sharpe': 11.16082411302992}
PASS  portfolio saves
PASS  temporary strategy and portfolio removed
```

## Browser check output

```
PASS  page loads and data arrives
PASS  freshness badge shows data-as-of and staleness  ->  FRESH · data as of 2026-11-11 08:50 CST · staleness 12 min · market open
PASS  readout shows OHLCV for ES 5m  ->  ES 5m2026-11-11 08:45 CSTO 7605.75H 7606.75L 7593.25C 7602.00V 26,699RTH
PASS  price and volume panes render
PASS  attribution notice present
PASS  continuity disclosure shown  ->  Yahoo's own continuous front-month series. NOT back-adjusted, and Yahoo does not publish its roll dates, so price jumps appear at rolls (known ones are marked).
PASS  data-check line shown  ->  Data check: 99.01% of expected bars present (38 missing, longest gap 19 bars from 2026-11-05 11:05 CST)
PASS  session shading is painted  ->  {"plain":567,"shaded":1389}
PASS  crosshair updates readout  ->  ES 5m2026-11-10 17:25 CSTO 7561.75H 7563.75L 7559.00C 7562.75V 1,110Overnight || ES 5m2026-11-11 01:20 CSTO 7587.25H 7590.00L 7587.25C 7589.50V 1,159Overnight
PASS  mouse wheel zoom changes the view  ->  ES 5m2026-11-10 12:35 CSTO 7515.25H 7521.25L 7512.50C 7513.00V 10,978RTH || ES 5m2026-11-10 13:35 CSTO 7534.00H 7535.00L 7526.25C 7526.50V 10,319RTH
PASS  drag pans the chart
PASS  timeframe switch to 1m  ->  FRESH · data as of 2026-11-11 08:52 CST · staleness 10 min · market open | Cache: 20/21 days local, 1 provider call(s)
PASS  timeframe switch to 15m  ->  FRESH · data as of 2026-11-11 08:50 CST · staleness 12 min · market open | Cache: 21/22 days local, 1 provider call(s)
PASS  timeframe switch to 1h  ->  FRESH · data as of 2026-11-11 08:50 CST · staleness 12 min · market open | Cache: 181/182 days local, 1 provider call(s)
PASS  timeframe switch to 5m  ->  FRESH · data as of 2026-11-11 08:50 CST · staleness 12 min · market open | Cache: 21/21 days local, 0 provider call(s)
PASS  range selector changes the loaded period  ->  Cache: 6/6 days local, 0 provider call(s)
PASS  symbol switch to NQ shows NQ prices  ->  ES close 7602, NQ close 28246.75
PASS  time zone switch changes display  ->  ES 5m2026-11-11 14:45 UTCO 7605.75H 7606.75L 7593.25C 7602.00V 26,699RTH
PASS  Databento option disabled without a key
PASS  Yahoo contracts source loads a back-adjusted series  ->  Back-adjusted continuous series built here from individual contracts. Past price levels are shifted and will not match historical quotes.
PASS  stale data turns badge red with a banner  ->  STALE · data as of 2026-10-31 19:00 CDT · staleness 15303 min · market open | STALE: data is 15303 minutes behind the market (limit 60). Do not treat it as current.
PASS  failed load clears chart and says NO DATA  ->  Simulated provider failure
PASS  SMA crossover runs end to end from the UI  ->  Net P&L$24,634.50Trades129Win rate32.6%Average win$1,488.24Average loss-$435.30Profit factor1.65Max drawdown$18,751.00 (18.7%)Sharpe ratio4.14Time in market98.4%Commission paid$903.00Slippage cost$3,225.00
PASS  equity and drawdown charts render
PASS  trade list shown  ->  129 rows
PASS  CSV export downloads the trade list  ->  direction,quantity,entry_time,entry_price,exit_time,exit_price,bars_held,gross_pnl,commission,net_pnl,exit_reason,entry_tag
PASS  re-run on the same data is identical  ->  Identical to the previous run (same data, settings and result fingerprint). | Fingerprint de93794143e9afaf
PASS  breakout with ATR stop runs end to end from the UI  ->  Done: 96 trades over 3814 bars.
PASS  backtest says the commission is an estimate  ->  Unadjusted continuous data: roll jumps can create fake profits or losses.38 expected bars are missing from this data (99.01% present).The default commission is a deliberately high estimate ($3.50 per contract per side, D-055), not your broker's figure. Change it in the Fees step if you know your rat
PASS  overfitting warning shown before running  ->  Warning: Choosing settings by testing many combinations on the same data overfits: the best in-sample result is partly luck and usually looks worse on new data. Judge settings by their out-of-sample column, and treat even that with caution.
PASS  sweep shows in-sample and out-of-sample side by side  ->  4 rows | Settings|In-sample (used to choose)|Out-of-sample (unseen)|Net P&L|Trades|Win %|PF|Sharpe|Max DD|Net P&L|Trades|Win %|PF
PASS  walk-forward runs and reports combined out-of-sample  ->  Combined out-of-sample: $39,759.50 over 54 trades. The same folds in-sample: $22,042.00.
PASS  BTC chart loads from Binance with 24/7 session and BTC prices  ->  {"shown":true,"label":true,"close":73540.1,"source":"binance"} | BTC 5m2026-11-11 08:55 CSTO 73555.8H 73642.7L 73479.1C 73540.1V 459.81824/7
PASS  BTC source list offers only Binance
PASS  percentage commission field shown for BTC
PASS  BTC backtest runs end to end  ->  Done: 238 trades over 5759 bars.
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
PASS  robustness report: stress table, bootstrap and reshuffle  ->  5 stress rows | Drawing the trades again at random: net P&L 5th percentile -$6,541.75, median $22,940.75, 
PASS  bootstrap histogram drawn
PASS  stability heatmap: 3 x 2 grid of out-of-sample results  ->  6 cells
PASS  optimizer hands the top setting over with 6 settings tried  ->  6
PASS  deflated Sharpe accounts for the 6 settings tried  ->  Sharpe 4.14 · chance the true Sharpe is above zero (PSR) 88.1% · after 6 setting(s) tried, luck alone would give a best Sharpe of about 1.90; chance this result
PASS  builder combo box offers 160+ indicator choices  ->  162 options
PASS  rules built with the combo box (search 'rsi relative' finds RSI)  ->  true true
PASS  strategy saves and shows a readable summary  ->  Saved as strategies/ui-check-rsi.json | Long entry: RSI(close,14) is below 30Long exit rules: RSI(close,14) is above 60
PASS  builder stages are numbered 1 to 8
PASS  Save and backtest opens Backtest with the builder strategy  ->  builder:ui-check-rsi
PASS  builder strategy backtests and passes the automatic look-ahead check  ->  Done: 18 trades over 3814 bars. | Look-ahead check passed (3 cut points)
PASS  builder strategy optimizes (first two settings varied, stability map shown)  ->  9 rows
PASS  Add to portfolio builds legs from Backtest (ES and BTC)  ->  2 legs
PASS  portfolio runs: legs, correlation, diversification and stress  ->  Done: 2 legs over 21 active days. | Diversification: the legs' drawdowns add up to $18,779.85 on their own, but the portfolio's worst drawdown was $13,197.1
PASS  portfolio equity chart drawn
PASS  custom weights 3 : 1 become 75% / 25%  ->  75.0%,25.0%
PASS  portfolio saves  ->  Saved as portfolios/ui-check-portfolio.json
PASS  ES footprint says trade data not configured  ->  Trade data not configured for ES. Footprints need every individual trade with its aggressor side, and no free source of that exists for CME futures. Configure a paid trade-data provider (for example Databento), or use BTC or ETH, which use Binance's free data.
PASS  BTC footprint candles drawn in the chart (buyer and seller colours, readout with POC)  ->  {"green":2475,"red":4323} | BTC 15m footprint2026-11-09 09:45 CSTO 75381.7H 75547.7L 75366.7C 75500.0V 3.6kΔ 140Cum Δ 
PASS  ETH footprint candles drawn in the chart (buyer and seller colours, readout with POC)  ->  {"green":1852,"red":6625} | ETH 15m footprint2026-11-09 09:45 CSTO 2141.80H 2151.25L 2141.44C 2146.64V 144kΔ -4.9kCum 
PASS  live footprint loads, labelled approximate, fresh  ->  FRESH · data as of 2026-11-11 09:00 CST · staleness 4 min · market open | BTC 1m footprint2026-11-11 09:03 CSTO 73598.5H 73600.0L 73566.1C 73598.6V 31.9Δ 2.31Cum Δ 55.2POC 73570.0≈ approximate (
PASS  BTC gamma panel labelled ESTIMATE with walls and zero gamma  ->  Price used 74040.44Total GEX -$92.2M per 1% move (est.)Zero gamma 75890 (est.)Call wall 80000 (est.)Put wall 72000 (est.)425 options, 7 expiries, source deribit
PASS  gamma by-strike plot drawn  ->  82 bars
PASS  ES gamma says options data not configured  ->  Options data not configured for ES. Gamma levels need the full options chain with open interest; no free source exists for CME options. BTC and ETH use Deribit's free data.
PASS  no JavaScript or browser errors  ->  Failed to load resource: the server responded with a status of 503 (Service Unavailable) http://localhost:8124/api/footprint?symbol=ES&interval=5m&row_size=0.25&date=2026-11-09&start_hour=13&hours=3 ; Failed to load resource: the server responded with a status of 503 (Service Unavailable) http://loc
```
