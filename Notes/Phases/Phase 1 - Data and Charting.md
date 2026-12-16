---
tags: [phase]
phase: 1
status: complete-improved-awaiting-review
---

# Phase 1: Data and Charting

Up: [[Index]]. Evidence: [[2026-11-09 Phase 1 Verification]].

> **In plain words:** the first part of the project: fetching prices, checking them and showing them as a chart.

## Acceptance

| Requirement | Result | How it was checked |
|---|---|---|
| App starts with one command | Done | `python run.py --no-browser`, from a rebuilt environment |
| Loads ES from cache or fallback adapter | Done | Live Yahoo, then 21/21 days from cache |
| Displays correctly | Done | Headless Edge; 1,911 bars matched a direct download |
| Tests pass | Done | 128 passed |

## Requirements

| Item | Result | Tested how |
|---|---|---|
| yfinance adapter, 1m/5m/15m/1h, respecting limits | Done | Unit tests and live |
| Databento adapter, key from env, optional | Built | **Stand-in client only** |
| Parquet cache by symbol and date; re-requests hit it | Done | Unit tests and live |
| Back-adjusted rolling, documented dates | Built | Unit tests only; see below |
| Test: no artificial gap at a roll | Done | Plus a negative control |
| Candlestick and volume panes | Done | Browser |
| Timeframe and symbol switching | Done | Browser |
| Pan, zoom, crosshair OHLCV readout | Done | Browser |
| Freshness badge and stale warning | Done | Browser and unit tests |
| RTH and overnight shading | Done | Browser, with a cosmetic issue below |
| FastAPI OHLCV endpoints | Done | Unit tests and live |

## Not verified

- **Databento has never been called for real.** No key is available. Signatures were read from the installed package.
- **Back-adjustment has only run on synthetic data**, because it needs per-contract bars from Databento.
- **CME's roll page** could not be read. The rule comes from two sources quoting it.
- **Automatic browser opening** in `run.py` was not exercised, to avoid opening windows on the owner's desktop.

## Known limitations

- The Yahoo continuous series is not back-adjusted. Known roll jumps are marked ([[D-023 Yahoo's own rolls are recorded and marked|D-023]]); the Yahoo contracts source is adjusted.
- Holidays are modelled only for 2026-01-01 to 2027-12-24, from sources not checked against CME ([[D-020 Holiday calendar from secondary sources|D-020]]).

## Resolved in [[2026-11-09 S2 Improvements]]

- ~~Hourly chart near the 60-minute limit~~: provisional bars ([[D-021 Provisional bars from completed 5m bars|D-021]])
- ~~Holidays not modelled~~: holiday calendar
- ~~Striped session shading~~: solid bands ([[D-026 Session shading drawn as a chart primitive|D-026]])
- ~~Back-adjustment only on synthetic data~~: partly; real-data check possible from 2026-12-14 ([[D-022 Yahoo per-contract source|D-022]])

## Bugs found and fixed

See [[CL-20261109T212118Z]] and [[CL-20261109T220226Z]].
