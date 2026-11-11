---
tags: [reference]
---

# File Catalog

Up: [[Index]] · Exact hashes for any moment are in `Notes/Manifests/`; full history is on GitHub.

> **In plain words:** A list of every file in the project and what it's for.

## Root and config

| File | Purpose |
|---|---|
| `run.py` | One command: set up, build the web interface, serve, or test |
| `pyproject.toml`, `requirements.in`, `requirements*.txt` | Python settings and exact package pins |
| `.gitignore`, `.gitattributes`, `.git` (pointer file) | Git settings; database is outside OneDrive (D-029) |
| [[README]], [[CLAUDE]], [[DECISIONS]] | Project documents |
| `config/contracts.toml` | Contract specs, sessions, roll rule |
| `config/execution.toml` | Backtest costs: commission (placeholder), slippage, capital |
| `config/holidays.toml` | Holiday hours, with sources |
| `config/observed_rolls.toml` | Yahoo's own roll jumps |

## Python: `src/tradinglab/`

| File | Purpose |
|---|---|
| `settings.py`, `contracts.py` | Paths, limits, config loading |
| `sessions.py`, `freshness.py`, `quality.py` | Sessions and holidays, staleness rule, gap report |
| `data/schema.py`, `data/errors.py` | Bar format; user-facing errors |
| `data/adapters/*.py` | Yahoo continuous and per-contract; Databento |
| `data/cache.py`, `data/service.py` | Parquet cache; entry point with provisional bars |
| `data/rolls.py`, `data/continuous.py` | Roll calendar, back-adjustment |
| `backtest/orders.py` | Order, Fill, Trade |
| `backtest/context.py` | What a strategy may see (read-only, copies only) |
| `backtest/strategy.py`, `backtest/strategies.py` | Strategy interface; the two examples |
| `backtest/engine.py` | The event loop and fill rules |
| `backtest/metrics.py` | Metric formulas |
| `backtest/lookahead.py` | Truncate-and-mirror look-ahead check |
| `backtest/evaluation.py` | Train/test split, sweep, walk-forward |
| `backtest/config.py`, `backtest/report.py` | Cost settings (per-contract or %); JSON and CSV output |
| `data/binance_http.py` | Free Binance requests, rate limits, clear errors |
| `data/adapters/binance_adapter.py` | Crypto bars (BTC, ETH) |
| `orderflow/trades.py` | Trade-data interface, Binance source, hourly cache |
| `orderflow/footprint.py` | Footprint calculation and exact comparison with exchange bars |
| `api/footprint_routes.py` | Footprint endpoint |
| `orderflow/features.py` | Per-bar order-flow columns and stacked imbalances for backtests |
| `backtest/orderflow_strategies.py` | Three example order-flow strategies |
| `backtest/portfolio.py` | Portfolio combination maths |
| `api/portfolio_routes.py` | Portfolio endpoints |
| `portfolio_store.py` | Saved portfolios in `portfolios/` |
| `builder/indicators.py` | Indicator catalogue (all causal) |
| `builder/spec.py` | Builder definition format, validation, optimizable settings |
| `builder/strategy.py` | Runs a definition as a strategy |
| `builder/store.py` | Saved strategies in `strategies/` |
| `api/builder_routes.py` | Builder endpoints |
| `backtest/robustness.py` | Monte Carlo, bootstrap, probabilistic/deflated Sharpe, cost stress |
| `backtest/risk.py` | Risk layer: stops, targets, sizing, time exit, daily loss limit |
| `options/gamma.py` | Gamma and GEX estimates, zero gamma, walls |
| `options/recorder.py` | Hourly gamma snapshot recorder (D-061) |
| `options/deribit.py` | Free Deribit options chain (BTC, ETH) |
| `api/gamma_routes.py` | Gamma endpoint (every output an ESTIMATE) |
| `api/app.py`, `api/backtest_routes.py` | FastAPI routes; serves the built web interface |

## Web interface: `frontend/` (React + TypeScript)

| File | Purpose |
|---|---|
| `package.json`, `package-lock.json` | Exact npm pins (45 packages) |
| `tsconfig.json`, `vite.config.ts`, `index.html` | Build settings |
| `src/api.ts`, `src/format.ts` | Typed API client; time and number formatting |
| `src/chart/sessionShade.ts`, `src/chart/markers.ts` | Overnight shading; roll markers |
| `src/components/*.tsx` | Tabs (Chart, Backtest, Optimize, Footprint), chart, badge, forms, tables |
| `src/footprintGrid.ts` | Footprint grid layout and colours |
| `src/logic.test.ts` | Frontend unit tests |

## Tests: `tests/` (478 tests)

| File | Covers |
|---|---|
| `conftest.py`, `backtest_helpers.py` | Fakes and builders |
| `test_contracts_and_schema.py`, `test_sessions.py`, `test_holidays.py`, `test_freshness.py` | Specs, sessions, holidays, staleness |
| `test_rolls.py`, `test_continuous.py`, `test_cache.py`, `test_adapters.py` | Data layer |
| `test_api.py`, `test_improvements.py` | Chart API, provisional bars, gap report |
| `test_engine_fills.py` | Fill rules, slippage, commissions, tick grid |
| `test_lookahead.py` | Look-ahead guard, with negative controls |
| `test_metrics.py` | Metrics against hand calculations |
| `test_strategies_and_evaluation.py` | Example strategies, split, sweep, walk-forward |
| `test_backtest_api.py` | Backtest API, CSV, reproducibility |
| `test_orderflow.py` | Trade data, footprints, crypto sessions and fees |

## Scripts: `scripts/`

| File | Purpose | Needs |
|---|---|---|
| `notelog.py` | Timestamped changelog notes (requires `--plain`) | Nothing |
| `verify_footprint.py` | Footprint vs Binance's own bars, exactly | Network |
| `record_gamma.py` | Record one gamma snapshot (for Task Scheduler) | Network |
| `verify_gamma.py` | Our gamma vs Deribit's published gamma | Network |
| `run_backtest.py` | Full backtest from the command line | Network |
| `ui_check.mjs` | 72 browser checks in headless Edge | Running app |
| `smoke_live.py`, `verify_against_provider.py` | Live Yahoo checks | Network |
| `find_yahoo_rolls.py` | Finds Yahoo's own rolls | Network |
| `databento_check.py` | First real Databento test | API key |
| `roll_dates.py` | Generates [[Roll Dates]] | Nothing |
