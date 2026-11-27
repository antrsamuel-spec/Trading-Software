# Trading Research Platform

Charting, backtesting and order-flow footprints for CME equity index futures and crypto perpetuals (BTC, ETH): a Python backend and a React + TypeScript web interface.
Research and education only. Nothing here is trading advice, and the example strategies make no claim of profitability.

**Status:** Phase 3 (footprints) complete. Start at [[Index]]; for jargon-free explanations see [[Plain English Index]]; open items are in [[Needs Owner]].

## Requirements

- Python 3.11
- Node.js 20.19+ or 22.12+, to build the web interface

## Run it

From this folder:

```
python run.py
```

The first run, and any run after pinned packages change, sets everything up, which takes a few minutes. It then opens http://127.0.0.1:8000/. If it says the environment is in use, stop the running app (Ctrl+C in its terminal) and run it again.

| Command | What it does |
|---|---|
| `python run.py` | Set up if needed, build the web interface, start, open the browser |
| `python run.py --no-browser` | Same, without opening a browser |
| `python run.py --port 8010` | Use another port |
| `python run.py test` | Python tests, the TypeScript check and the frontend tests |

## The tabs

- **Chart:** candles, volume, overnight shading, freshness badge, roll markers, data check.
- **Backtest:** run an example strategy with your costs (dollars per contract for CME, a percentage for crypto). Shows metrics, equity and drawdown charts, the trade list with CSV download, and a re-run that proves the result repeats.
- **Optimize:** a parameter sweep with in-sample beside out-of-sample, or walk-forward, always under an overfitting warning.
- **Legal (scales icon above the cap):** imprint, terms, risk and no-advice statement, hypothetical-performance notice, privacy policy, browser storage, data sources and licences, open-source licences, trademarks, accessibility, and owner access. Your details go in `config/legal.toml`. On the public address, visitors get a read-only view without data whose licence allows only your personal use; you sign in with the owner access code printed in the console when the app starts.
- **Academy (cap icon above the gear):** a built-in course: five required phases (market basics, this app's chart, order flow, costs and risk, testing honestly) and optional tracks sorted by relevance. Lessons show their ideas on the live chart and walk through each tab; every lesson is also a full note in `Notes/Academy`.
- **Appearance (gear at the bottom of the left bar):** five layouts (Ribbon, Wide sidebar, Top tabs, Compact, Focus), six colour themes including a light one, and a colour picker for every colour; remembered in your browser.
- **Timeframes:** 1m, 5m, 15m, 30m, 1h, 2h, 4h, 1D (longer ones built from shorter bars; daily = one trading day).
- **Chart -> Footprint:** pick "Footprint" in the Chart menu to draw footprint candles in the chart: bid x ask per price row (zoom in to read), delta, point of control and cumulative delta, for BTC and ETH. A past day is exact; live windows reach back up to 24 hours (newest part at once, older hours load in the background) and are marked approximate. CME symbols show "Trade data not configured".
- **Chart -> Gamma levels (estimate):** options gamma levels for BTC and ETH from Deribit's free data: zero gamma, call wall, put wall and a by-strike plot. Every number is an ESTIMATE based on an assumption about who holds the options.
- **Order-flow strategies (BTC, ETH):** three example strategies that read buying and selling pressure per bar (stacked imbalance, delta divergence, delta momentum). Picking one switches the market to BTC/ETH and whole past days (1 to 14) from Binance's exact trade files.
- **Research (signal lab):** test whether any indicator predicts returns before building a strategy: buckets, information coefficient by horizon, unseen-data check, trading costs, stability over time, a multiple-testing bar and a plain verdict. "Use in a strategy" turns a signal into a Builder draft.
- **Positioning data (BTC, ETH):** funding, open interest, long/short ratios, taker ratio (Binance) and DVOL implied volatility (Deribit), free with years of history, as indicators in the Builder and the lab. Check them with `python scripts/verify_alt_data.py`.
- **Portfolio:** combine up to 10 strategy legs (any strategy, any market) with equal, custom or inverse-volatility weights: combined equity, correlation matrix, drawdown reduction from diversification, and portfolio robustness. "Add to portfolio" in Backtest adds the tested setup. Saved to `portfolios/`.
- **Builder:** make your own strategies without code: 162 indicator choices in searchable boxes, 8 stages (filters, long/short entry, exits, stops/targets/trailing, sizing, limits, save), unlimited rules. Saved to `strategies/`; "Save and backtest" / "Save and optimize" hand them over; every backtest runs an automatic look-ahead check.
- **Robustness:** "Test robustness" (Backtest) or "Test the top setting" (Optimize) opens a report: deflated Sharpe (luck from trying settings), bootstrap and reshuffled-trade Monte Carlo, Sharpe range, and double/triple cost stress. The optimizer also shows a stability map when two settings vary.
- **Backtest risk and fees:** numbered steps; stops, risk-to-reward targets, risk-% sizing, time exit, daily loss limit; standard fees pre-filled and editable; "Optimize this setup" hands everything to the Optimize tab.

Check footprints against Binance's own bars: `python scripts/verify_footprint.py --symbol BTC --date 2026-11-08`.
Check gamma against Deribit's own numbers: `python scripts/verify_gamma.py BTC 12`.

## Backtest from the command line

```
python scripts/run_backtest.py --symbol ES --interval 5m --days 20 --strategy sma_crossover --param fast=10 --param slow=30 --csv trades.csv --check-repro
```

It runs exactly the same code as the app, so any strategy works (built-in, order flow, `builder:<id>`), and
`--start`/`--end` reproduce a result from the app with the same fingerprint:

```
python scripts/run_backtest.py --strategy builder:example-rsi-pullback --symbol ES --start 2026-10-22T00:00:00Z --end 2026-11-11T00:00:00Z
```

## Check that everything works

With the app running: `python scripts/system_check.py` (or add the address, e.g. `http://localhost:8010`). It
exercises every feature with real data and checks the tabs agree with each other (about 25 checks, a few minutes).

Use the project's environment; see [[CLAUDE]] for the exact command. Fill rules: [[Fill Rules]].

## The freshness rule

All market data must be no more than **60 minutes behind the market**. The badge always shows `data as of` and the staleness. Over 60 minutes it turns red with a banner. When the market is closed (nights, weekends, holidays in [[Holiday Calendar]]), data up to the close counts as current. On 15m and 1h charts the bar still forming is drawn faded, built from completed 5m bars; it is never used in backtests.

## Data sources

| Menu name | Back-adjusted | Setup |
|---|---|---|
| Yahoo continuous (default) | No; known roll jumps are marked | None |
| Yahoo contracts | Yes | None; only contracts Yahoo still lists |
| Databento | Yes | `DATABENTO_API_KEY`; paid, $1 cap per request; not yet tested live |
| Binance perpetual (BTC, ETH) | Not needed (never expires) | None; free public data, trades included |

Details: [[Data Sources]].

## Where things are

| Path | Contents |
|---|---|
| `src/tradinglab/` | Python: data layer, backtest engine, API |
| `frontend/` | React + TypeScript source |
| `config/` | Contracts, execution costs, holidays, observed rolls |
| `tests/` | Python tests (`frontend/src/*.test.ts` for TypeScript) |
| `scripts/` | Live checks, CLI backtest, documentation tools |
| [[DECISIONS]] | Index of every non-obvious choice |
| `Notes/` | Changelog, findings, decisions, references, plain-English explanations |
| `Notes/Legal/` | The legal review: one note per topic, the texts visitors see, the owner checklist |
| `Notes/Academy/` | The Academy's lessons as notes (generated from `frontend/src/academy/lessons/`) |

Python environment, npm packages, built web interface, price cache and git database all live in `%LOCALAPPDATA%\TradingSoftware`, outside OneDrive. Set `TRADING_HOME` to move them.

## GitHub

Private repository: https://github.com/antrsamuel-spec/Trading-Software. Each phase arrives as a pull request for review.
