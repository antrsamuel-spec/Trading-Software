# Futures Trading Research Platform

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

## The four tabs

- **Chart:** candles, volume, overnight shading, freshness badge, roll markers, data check.
- **Backtest:** run an example strategy with your costs (dollars per contract for CME, a percentage for crypto). Shows metrics, equity and drawdown charts, the trade list with CSV download, and a re-run that proves the result repeats.
- **Optimize:** a parameter sweep with in-sample beside out-of-sample, or walk-forward, always under an overfitting warning.
- **Footprint:** bid and ask volume per price row, delta, point of control and cumulative delta, for BTC and ETH. A past day is exact; the last 5 to 30 minutes are live and marked approximate. CME symbols show "Trade data not configured".

Check footprints against Binance's own bars: `python scripts/verify_footprint.py --symbol BTC --date 2026-11-08`.

## Backtest from the command line

```
python scripts/run_backtest.py --symbol ES --interval 5m --days 20 --strategy sma_crossover --param fast=10 --param slow=30 --csv trades.csv --check-repro
```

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

Python environment, npm packages, built web interface, price cache and git database all live in `%LOCALAPPDATA%\TradingSoftware`, outside OneDrive. Set `TRADING_HOME` to move them.

## GitHub

Private repository: https://github.com/antrsamuel-spec/Trading-Software. Each phase arrives as a pull request for review.
