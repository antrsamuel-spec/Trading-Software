---
tags: [reference]
---

# File Catalog

Up: [[Index]] · Exact hashes for any moment are in `Notes/Manifests/`; full history is on GitHub.

> **In plain words:** A list of every file in the project and what it's for.

## Root and config

- `config/legal.toml`: operator details for the imprint and privacy policy, which data visitors may see, text versions (D-091)
- `src/tradinglab/legal.py`: public-access rules and owner code for the local server's API, rate limits, security headers incl. the browser engine's CSP (D-091, D-094)
- `src/tradinglab/browser.py`: the engine in the browser: patches for Pyodide, Binance market list, in-process ASGI requests, background steps (D-092, D-093)
- `src/tradinglab/fileio.py`: Parquet reads without folder-name columns (F-064)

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
| `data/resample.py` | 30m/2h/4h/1D bars built from shorter bars (D-085) |
| `data/adapters/base.py`, `yfinance_adapter.py`, `databento_adapter.py` | Provider interface; Yahoo; Databento |
| `data/adapters/binance_adapter.py` | Crypto bars (BTC, ETH) |
| `orderflow/trades.py` | Trade-data interface, Binance source, hourly cache |
| `orderflow/footprint.py` | Footprint calculation and exact comparison with exchange bars |
| `orderflow/heatmap.py` | Liquidity heatmap: order-book sampling and per-minute storage, Binance's daily depth archive (D-096) |
| `api/footprint_routes.py` | Footprint endpoint |
| `orderflow/features.py` | Per-bar order-flow columns and stacked imbalances for backtests |
| `backtest/orderflow_strategies.py` | Three example order-flow strategies |
| `altdata/sources.py`, `altdata/service.py` | Positioning and DVOL data: download, cache, timing-safe alignment |
| `research/signal.py`, `api/research_routes.py` | Signal lab |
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
| `api/heatmap_routes.py` | Heatmap endpoints: sample the book now, cells for a window (D-096) |
| `api/app.py`, `api/backtest_routes.py` | FastAPI routes; serves the built web interface |

## Web interface: `frontend/` (React + TypeScript)

| File | Purpose |
|---|---|
| `package.json`, `package-lock.json` | Exact npm pins (incl. two bundled font packages, D-084) |
| `tsconfig.json`, `vite.config.ts`, `index.html` | Build settings |
| `src/api.ts`, `src/format.ts` | Typed API client (requests go to the in-browser engine); time and number formatting |
| `src/engine/worker.ts`, `client.ts`, `protocol.ts`, `EngineBanner.tsx` | Pyodide worker running the Python engine; page-side client and test hook; messages; start-up banner (D-092) |
| `scripts/fetch_pyodide.mjs`, `scripts/build_engine.mjs` | Download and hash-check Pyodide; pack the Python source into `public/engine/bundle.json` (run before dev/build) |
| `src/tickers.ts`, `src/components/TickerSearch.tsx` | Ticker search: coin names, ranking, related coins, categories (D-095) |
| `src/chart/sessionShade.ts`, `src/chart/markers.ts` | Overnight shading; roll markers |
| `src/theme.ts` | Colours in use, themes, layout templates, CSS variables, live theme version (D-084, D-087) |
| `src/components/AppearanceTab.tsx` | Appearance page: layouts, themes, colour pickers |
| `src/components/Icons.tsx` | Navigation icons and brand mark |
| `src/setup.ts`, `src/builder.ts` | Shared setup/hand-over helpers; strategy-builder types and helpers |
| `src/chart/footprintSeries.ts` | Footprint candles drawn inside the chart |
| `src/footprintGrid.ts` | Footprint cell colours |
| `src/components/ChartTab.tsx`, `PriceChart.tsx`, `FootprintPanel.tsx`, `FootprintChart.tsx`, `GammaPanel.tsx` | Chart tab: candles, footprint candles, gamma levels |
| `src/components/HeatmapPanel.tsx`, `src/chart/heatmapLayer.ts` | Liquidity heatmap: loading and status line; drawing behind the candles (D-096) |
| `src/chart/layouts.ts`, `src/components/SplitView.tsx`, `LayoutIcon.tsx`, `src/ids.ts` | Multi-chart layouts: presets, resizable dividers, saved workspace, per-chart element ids (D-097) |
| `src/chart/indicators.ts`, `src/components/IndicatorMenu.tsx` | Chart indicators (overlays and resizable panes) and their menu (D-097) |
| `src/live/orderBook.ts`, `src/live/heatStore.ts`, `src/live/feed.ts` | Live order book from Binance's stream, half-second recording, shared connection per market (D-098) |
| `src/chart/liveHeatmap.ts`, `src/components/LiveHeatmapPanel.tsx` | Drawing and controls of the live order-book heatmap (D-098) |
| `src/live/candleFeed.ts`, `src/live/tape.ts`, `src/components/LiveBadge.tsx`, `src/components/LiveScreenPanel.tsx` | Live candles and live screen (D-099) |
| `src/calendar/events.ts`, `src/calendar/live.ts`, `src/components/CalendarTab.tsx` | Event calendar (D-100) |
| `src/components/BuilderTab.tsx`, `ComboBox.tsx` | Strategy builder and its searchable indicator boxes |
| `src/components/BacktestTab.tsx`, `OptimizeTab.tsx`, `StabilityHeatmap.tsx` | Backtest; optimizer and stability map |
| `src/components/ResearchTab.tsx`, `MiniCharts.tsx` | Signal lab and its charts |
| `src/components/RobustnessTab.tsx`, `PortfolioTab.tsx` | Robustness lab; portfolios |
| `src/components/DataSelector.tsx`, `Forms.tsx`, `StrategyForm.tsx`, `FreshnessBadge.tsx`, `MetricsGrid.tsx`, `SeriesChart.tsx` | Shared controls, numbered steps, risk and fee forms, charts |
| `src/academy/parse.ts`, `curriculum.ts` | Lesson file format and parser; required phases and optional tracks (D-090) |
| `src/academy/lessons/*.lesson` | The 42 lessons (source of the app's Academy and of `Notes/Academy/`) |
| `src/academy/figures.ts`, `demoInfo.ts`, `demos.ts` | Lesson diagrams (SVG); chart demonstrations computed from the bars on screen |
| `src/academy/AcademyTab.tsx`, `GuideCard.tsx`, `LearnLink.tsx`, `Markdown.tsx`, `guide.ts`, `lessons.ts`, `progress.ts`, `academy.css` | Academy home and lesson reader, guide card and spotlight, Learn buttons, rendering, navigation, progress, styles |
| `src/legal/docs/*.legal`, `texts.ts`, `docs.ts`, `licenses.json` | Legal texts with placeholders; parser; filled values; generated licence list (D-091) |
| `src/legal/LegalTab.tsx`, `Notices.tsx`, `access.ts`, `legal.css` | Legal tab, first-visit notice (gates the market connection, D-094), results notice, data credits, footer, storage clearing incl. IndexedDB |
| `vercel.json` | Static site: security headers (D-091, D-094) and long caching for `/pyodide/` (no `/api` forwarding since D-092) |
| `src/chart/highlight.ts`, `src/chart/annotate.ts` | Shaded bars and price zones; overlays, lines and markers for demonstrations |
| `src/*.test.ts` | Frontend unit tests (logic, order flow, robustness, builder, portfolio, appearance, Academy) |

## Tests: `tests/` (545 tests)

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
| `test_risk.py` | Risk layer by hand (stops, R targets, sizing, limits) |
| `test_gamma.py` | Gamma estimates by hand; Deribit parsing; recorder |
| `test_orderflow_strategies.py` | Order-flow features, strategies, look-ahead for order flow |
| `test_robustness.py` | Monte Carlo, PSR/DSR (vs the paper), cost stress |
| `test_builder.py` | Every indicator causal; rules; saving; API; negative control |
| `test_portfolio.py` | Portfolio maths by hand; API; drawdown on every bar |
| `test_altdata.py` | Positioning sources, caching, alignment edge cases |
| `test_signal.py` | Signal lab statistics by hand; positive and negative controls |
| `test_timeframes.py` | Longer timeframes; 24-hour footprints with background loading |
| `test_integration.py` | Same setup, same result in every tab and the command line (audit) |

## Scripts: `scripts/`

| File | Purpose | Needs |
|---|---|---|
| `notelog.py` | Timestamped changelog notes (requires `--plain`) | Nothing |
| `pyodide_tests.mjs` | The Python tests inside Pyodide, as the website's engine runs them (D-092) | Node 22+, downloads Pyodide once |
| `licenses.py` | Writes `frontend/src/legal/licenses.json` from the lock files; `--check` (run by `run.py test`) | Project venv |
| `legal_texts.ts` | Copies the legal texts to `Notes/Legal/Texts/`; `--check` (run by `run.py test`) | Node 22.18+ |
| `academy_notes.ts` | Writes `Notes/Academy/` from the lesson files; `--check` fails if out of date (run by `run.py test`) | Node 22.18+ |
| `verify_footprint.py` | Footprint vs Binance's own bars, exactly | Network |
| `record_gamma.py` | Record one gamma snapshot (for Task Scheduler) | Network |
| `verify_gamma.py` | Our gamma vs Deribit's published gamma | Network |
| `run_backtest.py` | Full backtest from the command line; same code as the app, any strategy | Network |
| `verify_alt_data.py` | Positioning data: files vs live, timing, leaks | Network |
| `system_check.py` | End-to-end check of a running app with real data (every feature, cross-tab agreement) | Running app, network |
| `ui_check.mjs` | Browser checks in headless Edge against the in-browser engine: every tab, ticker search, consent and contacted hosts, IndexedDB persistence, Academy, Legal (new output folder each run) | Running app |
| `smoke_live.py`, `verify_against_provider.py` | Live Yahoo checks | Network |
| `find_yahoo_rolls.py` | Finds Yahoo's own rolls | Network |
| `databento_check.py` | First real Databento test | API key |
| `roll_dates.py` | Generates [[Roll Dates]] | Nothing |
