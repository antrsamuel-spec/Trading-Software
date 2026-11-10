---
tags: [reference]
---

# File Catalog

Up: [[Index]]. Exact hashes for any moment are in `Notes/Manifests/`.

## Root and config

| File | Purpose |
|---|---|
| `run.py` | One-command setup, server and test runner |
| `pyproject.toml` | Project metadata and pytest settings |
| `requirements.in` | Direct dependencies, each justified |
| `requirements.txt` | All 44 packages pinned exactly |
| `requirements-databento.txt` | Extra pins, used only with a key |
| [[README]], [[CLAUDE]], [[DECISIONS]] | Project documents |
| `config/contracts.toml` | Contract specs, sessions, roll rule |
| `config/holidays.toml` | Holiday hours, with sources |
| `config/observed_rolls.toml` | Yahoo's own roll jumps |

## Application: `src/tradinglab/`

| File | Purpose |
|---|---|
| `settings.py` | Paths; 60-minute staleness limit |
| `contracts.py` | Loads the three config files |
| `sessions.py` | Trading day, RTH/ETH, holidays, market-open logic |
| `freshness.py` | The staleness rule |
| `quality.py` | Gap report |
| `data/schema.py` | Canonical bar format and validation |
| `data/errors.py` | User-facing errors, with HTTP status |
| `data/adapters/base.py` | Provider interface |
| `data/adapters/yfinance_adapter.py` | Yahoo continuous and per-contract |
| `data/adapters/databento_adapter.py` | CME contracts, cost guard, resampling |
| `data/cache.py` | Parquet store and refresh rules |
| `data/rolls.py` | Third Friday, roll dates, front-month segments |
| `data/continuous.py` | Back-adjustment |
| `data/service.py` | Entry point; provisional bars |
| `api/app.py` | FastAPI routes and static page |

## Web: `web/`

| File | Purpose |
|---|---|
| `index.html`, `styles.css` | Layout and appearance |
| `app.js` | Chart, shading plugin, markers, controls, freshness polling |
| `vendor/` | Lightweight Charts 5.2.1 and its licence |

## Tests: `tests/` (156 tests)

| File | Covers |
|---|---|
| `conftest.py` | Fake clock, fake adapter, bar builders |
| `test_contracts_and_schema.py` | Specs and bar validation |
| `test_sessions.py` | Session boundaries, DST |
| `test_holidays.py` | Holiday closes, trade dates, freshness on holidays |
| `test_freshness.py` | Staleness rule |
| `test_rolls.py` | Roll calendar against published dates |
| `test_continuous.py` | No gap at rolls, with a negative control |
| `test_cache.py` | Partitioning, refresh, limits, failures |
| `test_adapters.py` | Provider adapters on stand-in clients |
| `test_api.py` | HTTP behaviour, end to end |
| `test_improvements.py` | Provisional bars, gap report, contracts source, observed rolls |

## Scripts: `scripts/`

| File | Purpose | Needs |
|---|---|---|
| `notelog.py` | Timestamped changelog notes | Nothing |
| `roll_dates.py` | Generates [[Roll Dates]] | Nothing |
| `smoke_live.py` | Live Yahoo check | Network |
| `verify_against_provider.py` | Served bars vs direct download | Running app |
| `find_yahoo_rolls.py` | Finds Yahoo's own rolls | Network |
| `databento_check.py` | First real Databento test | API key |
| `ui_check.mjs` | 24 browser checks in headless Edge | Running app, Edge |
