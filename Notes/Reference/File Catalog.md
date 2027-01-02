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
| `src/chart/footprintLayer.ts`, `src/live/useFootprint.ts` | The trades drawn inside the candles, and their live loading (D-131) |
| `src/footprintGrid.ts` | Footprint cell colours |
| `src/components/ChartTab.tsx`, `PriceChart.tsx`, `Pop.tsx`, `GammaPanel.tsx` | Chart tab: candles with or without footprint, the Settings panel, gamma levels |
| `src/components/HeatmapPanel.tsx`, `src/chart/heatmapLayer.ts` | Liquidity heatmap: loading and status line; drawing behind the candles (D-096) |
| `src/chart/layouts.ts`, `LayoutIcon.tsx`, `src/ids.ts` | Multi-chart layouts: presets, resizable dividers, saved workspace, per-chart element ids (D-097) |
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
| `src/academy/lessons/*.lesson` | The lessons (source of the app's Academy and of `Notes/Academy/`) |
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

## OBRIUM programme documents

> **In plain words:** the papers of the new programme: how the app is built, what was checked, and where the work stands.

| File | Purpose |
|---|---|
| `docs/ARCHITECTURE.md` | Stack, folders, data flow, sources and storage of the app |
| `docs/AUDIT-CHECK.md` | Every item of the brief, checked against the app |
| `docs/PROGRESS.md` | Where the programme stands and the proposed plan |
| `docs/OWNER-TASKS.md` | What only the owner can do: imprint, web address, name check |
| `frontend/scripts/imprint.mjs` | Writes the imprint from the environment into the bundled settings |
| `frontend/brand/icon.svg` | The OBRIUM sign, used as the site's icon |
| `frontend/brand/manifest.webmanifest` | Name and icon for installing the site as an app |
| `frontend/brand/og.png` | Picture shown when the address is shared |

<!-- generated by scripts/file_list.py: do not edit below -->

## Every other file

> **In plain words:** this part is written by a program from the first comment in each file. A new file appears here by itself.

### Academy lessons and tests

| File | Purpose |
|---|---|
| `frontend/src/academy/Exercise.tsx` | A Python exercise inside a lesson ([[D-110 Quant track with Python exercises\|D-110]]): edit, run in the browser's Python lab, see what the checks say |
| `frontend/src/academy/MathTex.tsx` | Formulas in lessons ([[D-110 Quant track with Python exercises\|D-110]]), drawn by KaTeX |
| `frontend/src/academy/Practice.tsx` | Practice tasks and final tests ([[D-104 One course per topic\|D-104]]) |
| `frontend/src/academy/demos.ts` | Chart demonstrations for the Academy ([[D-090 The Academy - lessons in the app and in the vault\|D-090]]): pure functions from the bars on screen to annotations (markers, lines, overlays, shaded areas) plus sentences with the real numbers |
| `frontend/src/academy/drills.ts` | Academy practice tasks ([[D-104 One course per topic\|D-104]]): questions with new random numbers each time |
| `frontend/src/academy/exams/e-macro.exam` | Final test of track E-MACRO |
| `frontend/src/academy/exams/e-options.exam` | Final test of track E-OPTIONS |
| `frontend/src/academy/exams/p3.exam` | Final test of track P3 |
| `frontend/src/academy/exams/p4.exam` | Final test of track P4 |
| `frontend/src/academy/exams/p5.exam` | Final test of track P5 |
| `frontend/src/academy/exams/p6.exam` | Final test of track P6 |
| `frontend/src/academy/exams/p7.exam` | Final test of track P7 |
| `frontend/src/academy/exams/q1.exam` | Final test of track Q1 |
| `frontend/src/academy/exams/q2.exam` | Final test of track Q2 |
| `frontend/src/academy/exams/q3.exam` | Final test of track Q3 |
| `frontend/src/academy/exams/q4.exam` | Final test of track Q4 |
| `frontend/src/academy/exams/q5.exam` | Final test of track Q5 |
| `frontend/src/academy/exams/q6.exam` | Final test of track Q6 |
| `frontend/src/academy/exams/q7.exam` | Final test of track Q7 |
| `frontend/src/academy/exams/q8.exam` | Final test of track Q8 |
| `frontend/src/academy/glossary.ts` | Words the lessons use ([[D-104 One course per topic\|D-104]]) |
| `frontend/src/academy/lab.ts` | Page side of the Academy's Python lab ([[D-110 Quant track with Python exercises\|D-110]]) |
| `frontend/src/academy/labWorker.ts` | The Academy's Python lab ([[D-110 Quant track with Python exercises\|D-110]]): a second, small Pyodide that runs exercise code |
| `frontend/src/academy/lessons/e1-1-strike-map.lesson` | [[AC E2.1 Gamma, strike by strike]] |
| `frontend/src/academy/lessons/e1-2-expiry-map.lesson` | [[AC E2.2 Expiries and coins side by side]] |
| `frontend/src/academy/lessons/e1-3-gamma-field.lesson` | [[AC E2.3 The gamma field, and the replay of a day]] |
| `frontend/src/academy/lessons/e1-4-vanna-charm.lesson` | [[AC E2.4 Vanna and charm - when time and volatility move the hedge]] |
| `frontend/src/academy/lessons/e1-5-option-flow.lesson` | [[AC E2.5 Who pays for what - option trades as they happen]] |
| `frontend/src/academy/lessons/e1-6-gamma-state.lesson` | [[AC E2.6 The state of the market, and what could change it]] |
| `frontend/src/academy/lessons/e1-7-expected-range.lesson` | [[AC E2.7 The expected range on your chart]] |
| `frontend/src/academy/lessons/e2-1-us-figures.lesson` | [[AC E3.1 Reading a US figure - new, usual, unusual]] |
| `frontend/src/academy/lessons/e2-2-inflation-parts.lesson` | [[AC E3.2 What inflation is made of]] |
| `frontend/src/academy/lessons/e2-3-yield-curve.lesson` | [[AC E3.3 The yield curve in two and three dimensions]] |
| `frontend/src/academy/lessons/e2-4-real-yields.lesson` | [[AC E3.4 What is left after inflation]] |
| `frontend/src/academy/lessons/e2-5-rate-path.lesson` | [[AC E3.5 Where the key rate may go]] |
| `frontend/src/academy/lessons/e2-6-currency-strength.lesson` | [[AC E3.6 Which currency is moving]] |
| `frontend/src/academy/lessons/e2-7-oil-gas.lesson` | [[AC E3.7 Oil and gas - much or little for the season]] |
| `frontend/src/academy/lessons/e2-8-straits.lesson` | [[AC E3.8 Straits, ships and pictures from space]] |
| `frontend/src/academy/lessons/e2-9-one-year-chain.lesson` | [[AC E3.9 One year, one chain - from a strait to the key rate]] |
| `frontend/src/academy/lessons/e3-1-home-market.lesson` | [[AC E4.1 A contract that never closes on a market that does]] |
| `frontend/src/academy/lessons/e3-2-closed-exchange.lesson` | [[AC E4.2 Nights, weekends and the opening]] |
| `frontend/src/academy/lessons/e3-3-strength.lesson` | [[AC E4.3 Who is strong, and who is gaining]] |
| `frontend/src/academy/lessons/e3-4-daily-multiple.lesson` | [[AC E4.4 Three times a day is not three times a year]] |
| `frontend/src/academy/lessons/e3-5-one-bet-or-ten.lesson` | [[AC E4.5 One bet or ten What moves together]] |
| `frontend/src/academy/lessons/e3-6-test-payments.lesson` | [[AC E4.6 Funding, dividends and splits in a test]] |
| `frontend/src/academy/lessons/e4-1-events.lesson` | [[AC E1.1 What followed every time]] |
| `frontend/src/academy/lessons/e4-10-positions.lesson` | [[AC E1.10 Who holds the futures]] |
| `frontend/src/academy/lessons/e4-11-spot.lesson` | [[AC E1.11 Spot and contract]] |
| `frontend/src/academy/lessons/e4-12-liquidity.lesson` | [[AC E1.12 Dollar liquidity]] |
| `frontend/src/academy/lessons/e4-13-mood.lesson` | [[AC E1.13 Fear, greed and attention]] |
| `frontend/src/academy/lessons/e4-14-forward.lesson` | [[AC E1.14 After the test, lock it and wait]] |
| `frontend/src/academy/lessons/e4-2-luck.lesson` | [[AC E1.2 How much of it is luck]] |
| `frontend/src/academy/lessons/e4-3-scan.lesson` | [[AC E1.3 Testing 129 ideas at once]] |
| `frontend/src/academy/lessons/e4-4-seasons.lesson` | [[AC E1.4 Hours, weekdays, months]] |
| `frontend/src/academy/lessons/e4-5-lead.lesson` | [[AC E1.5 Who moves first]] |
| `frontend/src/academy/lessons/e4-6-like.lesson` | [[AC E1.6 It looks just like last March]] |
| `frontend/src/academy/lessons/e4-7-pairs.lesson` | [[AC E1.7 Two markets that belong together]] |
| `frontend/src/academy/lessons/e4-8-journey.lesson` | [[AC E1.8 One idea, from the first look to the last test]] |
| `frontend/src/academy/lessons/e4-9-other.lesson` | [[AC E1.9 Another market as a condition]] |
| `frontend/src/academy/lessons/e9-1-workspace.lesson` | [[AC E5.1 Layouts, colours and the Academy itself]] |
| `frontend/src/academy/lessons/p1-1-markets.lesson` | [[AC 1.1 What you are trading]] |
| `frontend/src/academy/lessons/p1-2-ticks.lesson` | [[AC 1.2 Ticks, points and what a move is worth]] |
| `frontend/src/academy/lessons/p1-3-candles.lesson` | [[AC 1.3 Reading a candlestick]] |
| `frontend/src/academy/lessons/p1-4-timeframes.lesson` | [[AC 1.4 Timeframes]] |
| `frontend/src/academy/lessons/p1-5-sessions.lesson` | [[AC 1.5 Trading hours and the crypto day]] |
| `frontend/src/academy/lessons/p1-6-volume.lesson` | [[AC 1.6 Volume]] |
| `frontend/src/academy/lessons/p2-1-chart-tour.lesson` | [[AC 2.1 The chart screen, piece by piece]] |
| `frontend/src/academy/lessons/p2-10-coin-pages.lesson` | [[AC 2.10 Know the coin, and compare it]] |
| `frontend/src/academy/lessons/p2-11-world-economy.lesson` | [[AC 2.11 The world economy on one screen]] |
| `frontend/src/academy/lessons/p2-12-options-terminal.lesson` | [[AC 2.12 Options in the terminal]] |
| `frontend/src/academy/lessons/p2-13-screener.lesson` | [[AC 2.13 Finding markets with a screener]] |
| `frontend/src/academy/lessons/p2-2-freshness.lesson` | [[AC 2.2 Fresh, stale and provisional data]] |
| `frontend/src/academy/lessons/p2-3-rolls.lesson` | [[AC 2.3 Perpetuals versus expiring futures]] |
| `frontend/src/academy/lessons/p2-4-data-quality.lesson` | [[AC 2.4 Where the data comes from and how it is checked]] |
| `frontend/src/academy/lessons/p2-5-chart-layouts.lesson` | [[AC 2.5 Several charts, indicators and resizing]] |
| `frontend/src/academy/lessons/p2-6-live-charts.lesson` | [[AC 2.6 Live candles and the orderbook]] |
| `frontend/src/academy/lessons/p2-7-terminal-commands.lesson` | [[AC 2.7 The desktop and its function bar]] |
| `frontend/src/academy/lessons/p2-8-terminal-functions.lesson` | [[AC 2.8 The terminal's functions]] |
| `frontend/src/academy/lessons/p2-9-market-monitor.lesson` | [[AC 2.9 The whole market at a glance]] |
| `frontend/src/academy/lessons/p3-01-aggressor.lesson` | [[AC 3.1 Bid, ask and the aggressor]] |
| `frontend/src/academy/lessons/p3-02-book-engine.lesson` | [[AC 3.2 What happens inside the order book]] |
| `frontend/src/academy/lessons/p3-03-participants.lesson` | [[AC 3.3 Who is trading, and why they do it]] |
| `frontend/src/academy/lessons/p3-04-dom-buttons.lesson` | [[AC 3.4 The orderbook (DOM) - every button and number]] |
| `frontend/src/academy/lessons/p3-05-dom-reading.lesson` | [[AC 3.5 Reading the orderbook like a professional]] |
| `frontend/src/academy/lessons/p3-06-heatmap-buttons.lesson` | [[AC 3.6 The heatmap and the Orderbook profile - every button and colour]] |
| `frontend/src/academy/lessons/p3-07-heatmap-reading.lesson` | [[AC 3.7 Reading the heatmap - what orders really did]] |
| `frontend/src/academy/lessons/p3-08-footprint-reading.lesson` | [[AC 3.8 Reading a footprint chart]] |
| `frontend/src/academy/lessons/p3-09-delta.lesson` | [[AC 3.9 Delta and cumulative delta]] |
| `frontend/src/academy/lessons/p3-10-imbalances.lesson` | [[AC 3.10 Imbalances and stacked imbalances]] |
| `frontend/src/academy/lessons/p3-11-poc.lesson` | [[AC 3.11 Point of control and volume at price]] |
| `frontend/src/academy/lessons/p3-12-hvn.lesson` | [[AC 3.12 HVN and the volume profile]] |
| `frontend/src/academy/lessons/p3-13-footprint-buttons.lesson` | [[AC 3.13 The footprint - every button and number]] |
| `frontend/src/academy/lessons/p3-14-absorption.lesson` | [[AC 3.14 Heavy absorption, and how to judge it]] |
| `frontend/src/academy/lessons/p3-15-footprint-playbook.lesson` | [[AC 3.15 Footprint patterns, and how to test each one]] |
| `frontend/src/academy/lessons/p3-16-tape-mastery.lesson` | [[AC 3.16 The trade list - speed, size and rhythm]] |
| `frontend/src/academy/lessons/p3-17-orderflow-session.lesson` | [[AC 3.17 Putting it together - one move, read from start to finish]] |
| `frontend/src/academy/lessons/p4-01-orders.lesson` | [[AC 4.1 Orders and how the backtester fills them]] |
| `frontend/src/academy/lessons/p4-02-costs.lesson` | [[AC 4.2 Trading costs]] |
| `frontend/src/academy/lessons/p4-03-stops-targets.lesson` | [[AC 4.3 Stops, targets and R]] |
| `frontend/src/academy/lessons/p4-04-sizing.lesson` | [[AC 4.4 Position sizing]] |
| `frontend/src/academy/lessons/p4-05-leverage.lesson` | [[AC 4.5 Leverage, margin and liquidation]] |
| `frontend/src/academy/lessons/p4-06-expectancy.lesson` | [[AC 4.6 Expectancy - what one trade is worth on average]] |
| `frontend/src/academy/lessons/p4-07-drawdown.lesson` | [[AC 4.7 Drawdowns and losing streaks]] |
| `frontend/src/academy/lessons/p4-08-survival.lesson` | [[AC 4.8 Survival - streaks, ruin and your own limits]] |
| `frontend/src/academy/lessons/p4-09-calendar.lesson` | [[AC 4.9 The event calendar]] |
| `frontend/src/academy/lessons/p4-10-news.lesson` | [[AC 4.10 News and sudden moves]] |
| `frontend/src/academy/lessons/p4-11-stress-tests.lesson` | [[AC 4.11 Stress tests for your positions]] |
| `frontend/src/academy/lessons/p4-12-notes.lesson` | [[AC 4.12 Notes, files and a copy of everything]] |
| `frontend/src/academy/lessons/p5-01-structure.lesson` | [[AC 5.1 Trends, ranges and swing points]] |
| `frontend/src/academy/lessons/p5-02-levels.lesson` | [[AC 5.2 Support, resistance and prior-day levels]] |
| `frontend/src/academy/lessons/p5-03-volatility.lesson` | [[AC 5.3 ATR and Bollinger Bands]] |
| `frontend/src/academy/lessons/p5-04-context.lesson` | [[AC 5.4 Context - what kind of market is this]] |
| `frontend/src/academy/lessons/p5-05-moving-averages.lesson` | [[AC 5.5 Moving averages and crossovers]] |
| `frontend/src/academy/lessons/p5-06-momentum.lesson` | [[AC 5.6 RSI, MACD and momentum]] |
| `frontend/src/academy/lessons/p5-07-vwap.lesson` | [[AC 5.7 VWAP, the average price paid]] |
| `frontend/src/academy/lessons/p5-08-positioning.lesson` | [[AC 5.8 Positioning - funding, open interest, ratios and DVOL]] |
| `frontend/src/academy/lessons/p5-09-gamma.lesson` | [[AC 5.9 Options gamma levels (estimates)]] |
| `frontend/src/academy/lessons/p5-10-setup-anatomy.lesson` | [[AC 5.10 The anatomy of a trade setup]] |
| `frontend/src/academy/lessons/p5-11-setup-pullback.lesson` | [[AC 5.11 Setup 1 - the pullback in a trend]] |
| `frontend/src/academy/lessons/p5-12-setup-breakout.lesson` | [[AC 5.12 Setup 2 - the breakout]] |
| `frontend/src/academy/lessons/p5-13-setup-reversal.lesson` | [[AC 5.13 Setup 3 - the failed break]] |
| `frontend/src/academy/lessons/p6-01-edge-map.lesson` | [[AC 6.1 Where an edge can come from]] |
| `frontend/src/academy/lessons/p6-02-signal-lab.lesson` | [[AC 6.2 Signal research - does this number predict anything]] |
| `frontend/src/academy/lessons/p6-03-builder-basics.lesson` | [[AC 6.3 Building a strategy without code]] |
| `frontend/src/academy/lessons/p6-04-builder-buttons.lesson` | [[AC 6.4 The Builder - every button and choice]] |
| `frontend/src/academy/lessons/p6-05-builder-recipes.lesson` | [[AC 6.5 Three recipes, step by step]] |
| `frontend/src/academy/lessons/p6-06-backtest-basics.lesson` | [[AC 6.6 What a backtest is, and the no-peeking rule]] |
| `frontend/src/academy/lessons/p6-07-backtest-buttons.lesson` | [[AC 6.7 The Backtest window - every setting and what it changes]] |
| `frontend/src/academy/lessons/p6-08-backtest-results.lesson` | [[AC 6.8 Reading backtest results]] |
| `frontend/src/academy/lessons/p6-09-statistics.lesson` | [[AC 6.9 The statistics you need]] |
| `frontend/src/academy/lessons/p6-10-overfitting.lesson` | [[AC 6.10 Optimizing without fooling yourself]] |
| `frontend/src/academy/lessons/p6-11-robustness.lesson` | [[AC 6.11 Robustness - skill, luck or fragile]] |
| `frontend/src/academy/lessons/p6-12-orderflow-strategies.lesson` | [[AC 6.12 Order-flow strategies and their limits]] |
| `frontend/src/academy/lessons/p6-13-portfolios.lesson` | [[AC 6.13 Combining strategies]] |
| `frontend/src/academy/lessons/p6-14-process.lesson` | [[AC 6.14 From idea to evidence - a research routine]] |
| `frontend/src/academy/lessons/p6-15-time-quarters.lesson` | [[AC 6.15 Time quarters - a popular idea, tested]] |
| `frontend/src/academy/lessons/p6-16-data-files.lesson` | [[AC 6.16 Data as files - check it yourself]] |
| `frontend/src/academy/lessons/p7-01-trading-plan.lesson` | [[AC 7.1 Your trading plan]] |
| `frontend/src/academy/lessons/p7-02-trade-lifecycle.lesson` | [[AC 7.2 One trade from idea to review]] |
| `frontend/src/academy/lessons/p7-03-trade-management.lesson` | [[AC 7.3 Managing open trades]] |
| `frontend/src/academy/lessons/p7-04-journal.lesson` | [[AC 7.4 Journal and review - learning from your own record]] |
| `frontend/src/academy/lessons/p7-05-psychology.lesson` | [[AC 7.5 The mental side of trading]] |
| `frontend/src/academy/lessons/p7-06-trader-routine.lesson` | [[AC 7.6 The working day of a trader]] |
| `frontend/src/academy/lessons/p7-07-practice-plan.lesson` | [[AC 7.7 Your practice plan - from watching to proof]] |
| `frontend/src/academy/lessons/p7-08-custody.lesson` | [[AC 7.8 When the exchange is the risk]] |
| `frontend/src/academy/lessons/p7-09-taxes.lesson` | [[AC 7.9 Taxes - an overview, with Germany as the example]] |
| `frontend/src/academy/lessons/p7-10-going-live.lesson` | [[AC 7.10 From practice to real money]] |
| `frontend/src/academy/lessons/p7-11-capstone.lesson` | [[AC 7.11 Your final project]] |
| `frontend/src/academy/lessons/q1-01-returns.lesson` | [[AC Q1.1 Returns, compounding and volatility drag]] |
| `frontend/src/academy/lessons/q1-02-probability.lesson` | [[AC Q1.2 Probability and Bayes' rule]] |
| `frontend/src/academy/lessons/q1-03-distributions.lesson` | [[AC Q1.3 Random variables and distributions]] |
| `frontend/src/academy/lessons/q1-04-moments.lesson` | [[AC Q1.4 Expectation, variance and correlation]] |
| `frontend/src/academy/lessons/q1-05-averages.lesson` | [[AC Q1.5 The laws of averages and the standard error]] |
| `frontend/src/academy/lessons/q1-06-calculus.lesson` | [[AC Q1.6 Calculus for finance]] |
| `frontend/src/academy/lessons/q1-07-optimisation.lesson` | [[AC Q1.7 Optimisation and the Kelly criterion]] |
| `frontend/src/academy/lessons/q1-08-vectors.lesson` | [[AC Q1.8 Vectors, matrices and portfolio risk]] |
| `frontend/src/academy/lessons/q1-09-matrices.lesson` | [[AC Q1.9 Eigenvalues, PCA and correlated simulation]] |
| `frontend/src/academy/lessons/q1-10-simulation.lesson` | [[AC Q1.10 Simulation and numerical methods]] |
| `frontend/src/academy/lessons/q2-01-estimators.lesson` | [[AC Q2.1 Estimators, bias and efficiency]] |
| `frontend/src/academy/lessons/q2-02-likelihood.lesson` | [[AC Q2.2 Maximum likelihood]] |
| `frontend/src/academy/lessons/q2-03-hypothesis.lesson` | [[AC Q2.3 Hypothesis tests, p-values and power]] |
| `frontend/src/academy/lessons/q2-04-bootstrap.lesson` | [[AC Q2.4 The bootstrap and permutation tests]] |
| `frontend/src/academy/lessons/q2-05-regression.lesson` | [[AC Q2.5 Linear regression]] |
| `frontend/src/academy/lessons/q2-06-regression-traps.lesson` | [[AC Q2.6 When regressions lie]] |
| `frontend/src/academy/lessons/q2-07-multiple-testing.lesson` | [[AC Q2.7 Multiple testing and data snooping]] |
| `frontend/src/academy/lessons/q2-08-bayesian.lesson` | [[AC Q2.8 Bayesian inference and shrinkage]] |
| `frontend/src/academy/lessons/q2-09-robust.lesson` | [[AC Q2.9 Robust statistics and tail estimation]] |
| `frontend/src/academy/lessons/q2-10-test-design.lesson` | [[AC Q2.10 Designing an honest test]] |
| `frontend/src/academy/lessons/q3-01-stationarity.lesson` | [[AC Q3.1 Stationarity and random walks]] |
| `frontend/src/academy/lessons/q3-02-dependence.lesson` | [[AC Q3.2 Testing for dependence]] |
| `frontend/src/academy/lessons/q3-03-arma.lesson` | [[AC Q3.3 AR, MA and ARMA models]] |
| `frontend/src/academy/lessons/q3-04-forecasting.lesson` | [[AC Q3.4 Forecasting honestly]] |
| `frontend/src/academy/lessons/q3-05-ewma.lesson` | [[AC Q3.5 Volatility clustering and EWMA]] |
| `frontend/src/academy/lessons/q3-06-garch.lesson` | [[AC Q3.6 GARCH volatility models]] |
| `frontend/src/academy/lessons/q3-07-regimes.lesson` | [[AC Q3.7 Structural breaks and regimes]] |
| `frontend/src/academy/lessons/q3-08-cointegration.lesson` | [[AC Q3.8 Cointegration and pairs]] |
| `frontend/src/academy/lessons/q3-09-kalman.lesson` | [[AC Q3.9 State-space models and the Kalman filter]] |
| `frontend/src/academy/lessons/q3-10-high-frequency.lesson` | [[AC Q3.10 Intraday data, realised volatility and seasonality]] |
| `frontend/src/academy/lessons/q4-01-brownian.lesson` | [[AC Q4.1 Brownian motion]] |
| `frontend/src/academy/lessons/q4-02-ito.lesson` | [[AC Q4.2 Itô's lemma and geometric Brownian motion]] |
| `frontend/src/academy/lessons/q4-03-options.lesson` | [[AC Q4.3 Options, payoffs and no-arbitrage]] |
| `frontend/src/academy/lessons/q4-04-binomial.lesson` | [[AC Q4.4 The binomial model and risk-neutral pricing]] |
| `frontend/src/academy/lessons/q4-05-black-scholes.lesson` | [[AC Q4.5 The Black–Scholes model]] |
| `frontend/src/academy/lessons/q4-06-greeks.lesson` | [[AC Q4.6 The Greeks]] |
| `frontend/src/academy/lessons/q4-07-delta-hedging.lesson` | [[AC Q4.7 Delta hedging in practice]] |
| `frontend/src/academy/lessons/q4-08-implied-vol.lesson` | [[AC Q4.8 Implied volatility and the smile]] |
| `frontend/src/academy/lessons/q4-09-mc-pricing.lesson` | [[AC Q4.9 Monte Carlo pricing and variance reduction]] |
| `frontend/src/academy/lessons/q4-10-futures-perps.lesson` | [[AC Q4.10 Futures, basis and perpetual funding]] |
| `frontend/src/academy/lessons/q5-01-mean-variance.lesson` | [[AC Q5.1 Mean–variance portfolios]] |
| `frontend/src/academy/lessons/q5-02-estimation-error.lesson` | [[AC Q5.2 Estimation error and shrinkage in portfolios]] |
| `frontend/src/academy/lessons/q5-03-risk-parity.lesson` | [[AC Q5.3 Risk contributions and risk parity]] |
| `frontend/src/academy/lessons/q5-04-factor-models.lesson` | [[AC Q5.4 Factor models and hedging]] |
| `frontend/src/academy/lessons/q5-05-var-es.lesson` | [[AC Q5.5 Value at risk and expected shortfall]] |
| `frontend/src/academy/lessons/q5-06-drawdowns.lesson` | [[AC Q5.6 The mathematics of drawdowns]] |
| `frontend/src/academy/lessons/q5-07-leverage-growth.lesson` | [[AC Q5.7 Leverage, growth and the Kelly portfolio]] |
| `frontend/src/academy/lessons/q5-08-correlation-regimes.lesson` | [[AC Q5.8 When correlations change]] |
| `frontend/src/academy/lessons/q5-09-performance.lesson` | [[AC Q5.9 Measuring performance honestly]] |
| `frontend/src/academy/lessons/q5-10-construction.lesson` | [[AC Q5.10 Building a portfolio in practice]] |
| `frontend/src/academy/lessons/q6-01-learning.lesson` | [[AC Q6.1 The learning problem in markets]] |
| `frontend/src/academy/lessons/q6-02-regularisation.lesson` | [[AC Q6.2 Regularisation - ridge and lasso]] |
| `frontend/src/academy/lessons/q6-03-cv.lesson` | [[AC Q6.3 Cross-validation for time series]] |
| `frontend/src/academy/lessons/q6-04-classification.lesson` | [[AC Q6.4 Classification and probabilities]] |
| `frontend/src/academy/lessons/q6-05-trees.lesson` | [[AC Q6.5 Trees, forests and boosting]] |
| `frontend/src/academy/lessons/q6-06-features-labels.lesson` | [[AC Q6.6 Features and labels for market data]] |
| `frontend/src/academy/lessons/q6-07-evaluation.lesson` | [[AC Q6.7 From predictions to profits]] |
| `frontend/src/academy/lessons/q6-08-overfitting.lesson` | [[AC Q6.8 Overfitting the search]] |
| `frontend/src/academy/lessons/q6-09-unsupervised.lesson` | [[AC Q6.9 Unsupervised learning - clusters and regimes]] |
| `frontend/src/academy/lessons/q6-10-neural-nets.lesson` | [[AC Q6.10 Neural networks, honestly]] |
| `frontend/src/academy/lessons/q7-01-spreads.lesson` | [[AC Q7.1 The spread, measured three ways]] |
| `frontend/src/academy/lessons/q7-02-impact.lesson` | [[AC Q7.2 Price impact]] |
| `frontend/src/academy/lessons/q7-03-order-flow.lesson` | [[AC Q7.3 The statistics of order flow]] |
| `frontend/src/academy/lessons/q7-04-execution.lesson` | [[AC Q7.4 Optimal execution]] |
| `frontend/src/academy/lessons/q7-05-market-making.lesson` | [[AC Q7.5 Market making and adverse selection]] |
| `frontend/src/academy/lessons/q7-06-realism.lesson` | [[AC Q7.6 Backtest realism - fills and costs]] |
| `frontend/src/academy/lessons/q7-07-research-design.lesson` | [[AC Q7.7 Research design and the research log]] |
| `frontend/src/academy/lessons/q7-08-data-pitfalls.lesson` | [[AC Q7.8 Data pitfalls]] |
| `frontend/src/academy/lessons/q7-09-capacity.lesson` | [[AC Q7.9 Capacity, crowding and alpha decay]] |
| `frontend/src/academy/lessons/q7-10-deployment.lesson` | [[AC Q7.10 From idea to live - monitoring and stopping]] |
| `frontend/src/academy/lessons/q8-01-trend.lesson` | [[AC Q8.1 Trend - the oldest documented edge]] |
| `frontend/src/academy/lessons/q8-02-carry.lesson` | [[AC Q8.2 Carry - being paid to hold]] |
| `frontend/src/academy/lessons/q8-03-momentum.lesson` | [[AC Q8.3 Momentum - winners against losers]] |
| `frontend/src/academy/lessons/q8-04-breadth.lesson` | [[AC Q8.4 Many small bets - ranking the top coins]] |
| `frontend/src/academy/lessons/q8-05-two-legs.lesson` | [[AC Q8.5 Two legs, one position - spot plus perpetual]] |
| `frontend/src/academy/lessons/q8-06-margin-simulator.lesson` | [[AC Q8.6 A margin and liquidation simulator]] |
| `frontend/src/academy/lessons/q8-07-locked-rules.lesson` | [[AC Q8.7 Locked rules and a counter that cannot forget]] |
| `frontend/src/academy/paths.ts` | Academy paths ([[D-194 The Academy has learning paths\|D-194]]): for one kind of trading, the lessons that matter for it, in clear sections and in the order to learn them |

### Terminal

| File | Purpose |
|---|---|
| `frontend/src/terminal/Calculator.tsx` | OVME ([[D-127 Options and stress tests in the browser\|D-127]]): price, Greeks and profit of one option or of several together, and what happens if the market changes |
| `frontend/src/terminal/Catalogue.tsx` | Every page of the app with the code that opens it: what the function bar shows before anything is typed ([[D-193 The terminal is an empty desktop with windows\|D-193]]) |
| `frontend/src/terminal/CommandLine.tsx` | The function bar in the top bar ([[D-123 Terminal with a command line\|D-123]], [[D-193 The terminal is an empty desktop with windows\|D-193]]): every market and page |
| `frontend/src/terminal/CompareScreens.tsx` | Markets next to each other ([[D-125 Coin pages and comparisons\|D-125]]): COMP, several coins on one scale, and CORR, how closely a list moves together |
| `frontend/src/terminal/CotScreen.tsx` | COT: who holds the futures ([[D-151 Futures positions count from their publication\|D-151]]) |
| `frontend/src/terminal/CvdScreen.tsx` | CVD: cumulative volume delta in a window of its own, perpetual and spot, from the exchange's own candles, which say how much of each was bought by the side that took the price |
| `frontend/src/terminal/DataScreen.tsx` | DATA ([[D-144 Options desk, rates and the world\|D-144]]): choose a set of data, look at it, save it as a file for a spreadsheet |
| `frontend/src/terminal/DeskBar.tsx` | The desktop's part of the top bar: the coin of the window in front, and the list of saved desktops ([[D-193 The terminal is an empty desktop with windows\|D-193]]) |
| `frontend/src/terminal/DeskTools.tsx` | What the chart windows share on the desktop: the drawing tool's bar and the keyboard shortcuts ([[D-108 Drawings alarms shortcuts setups\|D-108]], [[D-121 Chart names and one floating drawing bar\|D-121]], [[D-132 A quieter, professional design\|D-132]]) |
| `frontend/src/terminal/EconomyScreens.tsx` | The world economy ([[D-126 World economy from official sources\|D-126]]): ECON all countries, COUN one, FX currencies |
| `frontend/src/terminal/EdgeScreens.tsx` | Pages that look for an edge ([[D-149 Hours, leaders, similar times and pairs\|D-149]]): SEAS (hours, weekdays, months), LEAD (who moves first), LIKE (times that looked like this one) and PAIR (two markets that belong together) |
| `frontend/src/terminal/EnergyScreen.tsx` | ENRG ([[D-144 Options desk, rates and the world\|D-144]]): US oil and gas by week, against what is usual for the season |
| `frontend/src/terminal/FigureScreens.tsx` | ECST ([[D-126 World economy from official sources\|D-126]], [[D-144 Options desk, rates and the world\|D-144]]): the US figures that move markets, how unusual they are, and what inflation is made of |
| `frontend/src/terminal/GammaField.tsx` | GXF: the price with the strength of every strike behind it, over time, as a chart, a landscape and a replay |
| `frontend/src/terminal/GammaRegime.tsx` | RGM: the state of the options as a whole: gamma at other prices, what today's trades change, volatility, the next expiries and the record ([[D-144 Options desk, rates and the world\|D-144]]) |
| `frontend/src/terminal/GammaScreens.tsx` | What open options make hedging firms do ([[D-144 Options desk, rates and the world\|D-144]]): GEX strike by strike, GXM the expiries or the coins side by side |
| `frontend/src/terminal/GroupPicker.tsx` | Which markets a page shows ([[D-145 Every market, and the exchange behind it\|D-145]]): a class with one click, a sector from the menu |
| `frontend/src/terminal/HistoryScreen.tsx` | HIST ([[D-137 Your own long history\|D-137]]): your own long history of open interest and funding, added to while the app is open and never overwritten |
| `frontend/src/terminal/HomeFacts.tsx` | The part of DES about a stock, fund, metal or currency ([[D-145 Every market, and the exchange behind it\|D-145]]): what the contract follows and whether that is open |
| `frontend/src/terminal/ImportBox.tsx` | JRNL: trades from an exchange's CSV file, with the columns chosen by hand where the guess is wrong (brief item 26) |
| `frontend/src/terminal/JournalScreen.tsx` | JRNL ([[D-157 The trade journal counts in R and stays in the browser\|D-157]]): your own trades, one line each, counted in R, and whether there are enough of them to say anything |
| `frontend/src/terminal/LiqScreen.tsx` | LIQ: dollar liquidity ([[D-153 Dollar liquidity counts late\|D-153]]) |
| `frontend/src/terminal/MarketScreens.tsx` | The terminal's lists and pages about markets ([[D-123 Terminal with a command line\|D-123]]): W, MOST, DES, HP, FUND, OI, QR |
| `frontend/src/terminal/MonitorScreens.tsx` | The market monitor ([[D-124 Market monitor and fluid charts\|D-124]]): MAP, the whole market as a picture, and SECT, the market by sector |
| `frontend/src/terminal/MoodScreen.tsx` | MOOD: how frightened or greedy the crypto market is said to be (alternative.me, [[D-154 Fear and greed with its source beside it\|D-154]]) and how many people read about the market (Wikipedia, [[D-155 Attention is read from Wikipedia two days late\|D-155]]) |
| `frontend/src/terminal/NightScreens.tsx` | NITE and GAPS ([[D-145 Every market, and the exchange behind it\|D-145]]): what stocks, metals and currencies do while their exchange is closed, and what usually followed |
| `frontend/src/terminal/NotesScreen.tsx` | NOTE ([[D-128 Screener, news search, notes and files\|D-128]]): what you want to remember about a market, with the price of that moment |
| `frontend/src/terminal/OptionFlow.tsx` | FLOW: who buys and sells options, for how much, and what the firms on the other side must do about it ([[D-144 Options desk, rates and the world\|D-144]]) |
| `frontend/src/terminal/OptionScreens.tsx` | Options ([[D-127 Options and stress tests in the browser\|D-127]]): OMON the live chain, OVDV volatility by strike and expiry, GV past volatility against expected |
| `frontend/src/terminal/OtherScreens.tsx` | The terminal's charts, news, calendar, alarms and help ([[D-123 Terminal with a command line\|D-123]]) |
| `frontend/src/terminal/PerfScreen.tsx` | PERF ([[D-145 Every market, and the exchange behind it\|D-145]]): how the markets of a list or a sector did over days, weeks and months, who is strong, and who is gaining |
| `frontend/src/terminal/PropGuard.tsx` | JRNL: the prop firm guard (brief item 27) |
| `frontend/src/terminal/RatesScreens.tsx` | Interest rates ([[D-126 World economy from official sources\|D-126]], [[D-144 Options desk, rates and the world\|D-144]]): GC what governments pay for loans of every length, WIRP where the Fed's key rate may go |
| `frontend/src/terminal/RiskScreen.tsx` | RISK ([[D-127 Options and stress tests in the browser\|D-127]]): your own positions, typed in, and what they would gain or lose in a changed market |
| `frontend/src/terminal/SaveParts.tsx` | Taking things with you ([[D-128 Screener, news search, notes and files\|D-128]]): the save menu in every panel's title, and SAVE, everything you made as one file |
| `frontend/src/terminal/ScreenerScreen.tsx` | EQS ([[D-128 Screener, news search, notes and files\|D-128]]): every market that fits your conditions, live |
| `frontend/src/terminal/ShippingScreen.tsx` | SHIP ([[D-144 Options desk, rates and the world\|D-144]]): traffic through the world's straits, ports seen from space, and the ships in the Baltic Sea now |
| `frontend/src/terminal/SizeScreen.tsx` | "BTC RISK SIZE": how large a position may be for the money one is prepared to lose (OBRIUM item 10) |
| `frontend/src/terminal/SpotScreen.tsx` | SPOT: the spot market next to the perpetual contract ([[D-152 The spot market next to the contract\|D-152]]) |
| `frontend/src/terminal/TerminalTab.tsx` | The desktop ([[D-123 Terminal with a command line\|D-123]], [[D-193 The terminal is an empty desktop with windows\|D-193]]): nothing but the background until a function is opened; then up to six windows that float, overlap and can be dropped into set places, each showing one function for one market |
| `frontend/src/terminal/ToolScreen.tsx` | A tool (News, Backtest and the rest) as a window: it borrows the box the app built the tool into ([[D-189 The tool tabs are desktop windows too\|D-189]]) |
| `frontend/src/terminal/WindowFoot.tsx` | The strip at the bottom of a window ([[D-193 The terminal is an empty desktop with windows\|D-193]]): the gear that opens the window's settings, and the page's status beside it |
| `frontend/src/terminal/WorldScreens.tsx` | GLOB ([[D-144 Options desk, rates and the world\|D-144]]): the world on one page: satellite pictures, day and night, sea lanes, straits, storms, earthquakes, ships |
| `frontend/src/terminal/backup.ts` | Everything you made in this app as one file, and back ([[D-128 Screener, news search, notes and files\|D-128]]): settings, lists, notes, alarms, drawings, positions, progress in the Academy, strategies and portfolios |
| `frontend/src/terminal/command.ts` | Reads what was typed on the command line ([[D-123 Terminal with a command line\|D-123]]): a market, a function, or both, in either order, and what the function needs |
| `frontend/src/terminal/compare.ts` | The maths behind COMP, CORR and the performance lines of DES ([[D-125 Coin pages and comparisons\|D-125]]) |
| `frontend/src/terminal/datasets.ts` | DATA ([[D-144 Options desk, rates and the world\|D-144]]): what can be saved as a file, with exact numbers |
| `frontend/src/terminal/desks.ts` | Ready-made arrangements of panels ([[D-144 Options desk, rates and the world\|D-144]]): one choice in "View" opens a whole desk |
| `frontend/src/terminal/economyParts.tsx` | Parts shared by the economy screens ([[D-126 World economy from official sources\|D-126]], [[D-144 Options desk, rates and the world\|D-144]]) |
| `frontend/src/terminal/edge.ts` | The maths behind SEAS, LEAD, LIKE and PAIR ([[D-149 Hours, leaders, similar times and pairs\|D-149]]) |
| `frontend/src/terminal/export.ts` | Saving what a panel shows ([[D-128 Screener, news search, notes and files\|D-128]]): its tables as a CSV file or for pasting into a spreadsheet, or the whole panel as a picture |
| `frontend/src/terminal/exposureParts.tsx` | Parts shared by the screens about the firms that hedge options ([[D-144 Options desk, rates and the world\|D-144]]) |
| `frontend/src/terminal/functions.ts` | Every function of the terminal ([[D-123 Terminal with a command line\|D-123]]): one list for the command line, the panels, the help pages and the Academy |
| `frontend/src/terminal/journal.test.ts` | The trade journal: R, the numbers of the lesson, groups and storage |
| `frontend/src/terminal/journal.ts` | The trade journal ([[D-157 The trade journal counts in R and stays in the browser\|D-157]]): your own trades, typed in by you, counted in R (multiples of what was risked), with a plain statement of whether there are enough of them to mean anything |
| `frontend/src/terminal/journalImport.test.ts` | Bringing trades in from a CSV file, and the money the journal can count with (brief item 26) |
| `frontend/src/terminal/journalImport.ts` | Trades from a CSV file (brief item 26): either one row per trade, or one row per fill, which is merged into trades from flat to flat |
| `frontend/src/terminal/lists.ts` | Lists of markets for W, CORR and PERF ([[D-145 Every market, and the exchange behind it\|D-145]]): your own, and ready-made ones with the busiest markets of a class or a sector |
| `frontend/src/terminal/nights.ts` | What happens while the exchange behind a contract is closed ([[D-145 Every market, and the exchange behind it\|D-145]]): the move from its close to its next opening, and what the next session made of it |
| `frontend/src/terminal/optionParts.tsx` | Parts and number formats shared by the option and risk screens ([[D-127 Options and stress tests in the browser\|D-127]]) |
| `frontend/src/terminal/parts.tsx` | Small parts shared by the terminal's screens ([[D-123 Terminal with a command line\|D-123]]) |
| `frontend/src/terminal/phone.ts` | One window at a time on a phone, changed by swiping (brief item 31) |
| `frontend/src/terminal/prop.test.ts` | The prop firm guard: the owner's own rules against the trades in the journal (brief item 27) |
| `frontend/src/terminal/prop.ts` | The prop firm guard (brief item 27): the limits the owner typed in, against the trades in the journal |
| `frontend/src/terminal/screen.ts` | The maths behind EQS, the market screener ([[D-128 Screener, news search, notes and files\|D-128]]): what can be asked, how a condition is written, and which markets fit |
| `frontend/src/terminal/sectors.ts` | Sectors of the crypto market ([[D-124 Market monitor and fluid charts\|D-124]]), from the exchange's own categories, and of stocks, metals, energy and currencies ([[D-145 Every market, and the exchange behind it\|D-145]]), from the app's own table |
| `frontend/src/terminal/shelves.test.ts` | The order of the list of everything: favourites, then the main pages, then the rest (brief items 35, 43, 47) |
| `frontend/src/terminal/shelves.ts` | The order of the list of everything: the owner's favourites, then the main pages, then the rest under Advanced (brief items 35, 43, 47) |
| `frontend/src/terminal/store.ts` | The desktop's state ([[D-123 Terminal with a command line\|D-123]], [[D-193 The terminal is an empty desktop with windows\|D-193]]): one desktop on screen with at most six windows, each with a market, a function and a colour |
| `frontend/src/terminal/strength.ts` | The maths behind PERF ([[D-145 Every market, and the exchange behind it\|D-145]]): how markets did over several periods, how unusual that was for each of them, and who is strong against the others |
| `frontend/src/terminal/tools.ts` | The tools that used to be tabs of their own, as desktop windows ([[D-189 The tool tabs are desktop windows too\|D-189]]) |
| `frontend/src/terminal/treemap.ts` | Rectangles whose areas match their values, as close to squares as possible ([[D-124 Market monitor and fluid charts\|D-124]]; "squarified" treemap) |

### Options and risk

| File | Purpose |
|---|---|
| `frontend/src/options/chain.ts` | The options of one coin as Deribit lists them ([[D-127 Options and stress tests in the browser\|D-127]]), and its volatility by strike and expiry |
| `frontend/src/options/exposure.ts` | What open options mean for the firms that must hedge them ([[D-144 Options desk, rates and the world\|D-144]]) |
| `frontend/src/options/feed.ts` | Live options of one coin from Deribit ([[D-127 Options and stress tests in the browser\|D-127]]), asked by this browser: the overview of all options every 30 seconds, and one connection for the volatility of every option and the index price (about once a second) and the best bid and ask of the options on scree |
| `frontend/src/options/field.ts` | The strength of every strike over time, and the levels that follow from it ([[D-144 Options desk, rates and the world\|D-144]]) |
| `frontend/src/options/flow.ts` | Trades of options: the last 24 hours, and live ([[D-144 Options desk, rates and the world\|D-144]]) |
| `frontend/src/options/gammaGolden.json` | Expected gamma numbers, made by the Python engine; the options screens and the engine are both tested against it ([[D-144 Options desk, rates and the world\|D-144]]) |
| `frontend/src/options/history.ts` | Daily prices since a market opened, and what past volatility looked like ([[D-127 Options and stress tests in the browser\|D-127]]) |
| `frontend/src/options/legs.ts` | Positions made of options and perpetuals ([[D-127 Options and stress tests in the browser\|D-127]]): value now, at another price, volatility and day, and at expiry |
| `frontend/src/options/pricing.ts` | Option prices and Greeks ([[D-127 Options and stress tests in the browser\|D-127]]): Black's formula on the futures price of the same expiry, interest rate zero, 365-day years |
| `frontend/src/options/record.ts` | A record of the options, written while the app is open ([[D-144 Options desk, rates and the world\|D-144]]) |
| `frontend/src/options/risk.ts` | Stress tests of your own positions ([[D-127 Options and stress tests in the browser\|D-127]]): every option is priced again for the changed market |
| `frontend/src/options/sizing.ts` | Position size from the money at risk (OBRIUM item 10): size = risk / (distance to the stop + costs per unit) |

### World economy

| File | Purpose |
|---|---|
| `frontend/src/economy/bis_stored.json` | Stored copy of the BIS statistics the economy screens show while the BIS is down ([[D-166 When the BIS is down, a dated copy is shown\|D-166]]): made by scripts/bis_snapshot.py |
| `frontend/src/economy/countries.ts` | Economies of the terminal's world table and country pages ([[D-126 World economy from official sources\|D-126]]) |
| `frontend/src/economy/curves.ts` | Yield curves over time: moves, gaps between lengths, inflation that is priced in, and where short rates may go ([[D-144 Options desk, rates and the world\|D-144]]) |
| `frontend/src/economy/energy.ts` | US oil and gas by week ([[D-144 Options desk, rates and the world\|D-144]]): the history that ships with the app joined with the newest week, and what is usual for the season |
| `frontend/src/economy/figures.ts` | US economic figures as they are reported, and the result of a past calendar event ([[D-126 World economy from official sources\|D-126]]) |
| `frontend/src/economy/measures.ts` | What the economy pages calculate ([[D-126 World economy from official sources\|D-126]]) |
| `frontend/src/economy/prices.ts` | What US inflation is made of ([[D-144 Options desk, rates and the world\|D-144]]): weights, changes and what each part adds to the total |
| `frontend/src/economy/sources.ts` | Official economic data ([[D-126 World economy from official sources\|D-126]]), asked by this browser itself: central-bank rates, inflation, debt and currency strength from the BIS, the euro curve from the ECB, reference exchange rates from Frankfurter (the ECB's), US figures from the Bureau of Labor Statis |
| `frontend/src/economy/stored.test.ts` | Tests: the stored BIS copy |
| `frontend/src/economy/us_energy.json` | Ten years of weekly US oil and gas figures ([[D-144 Options desk, rates and the world\|D-144]]): US Energy Information Administration, made by scripts/us_energy.py |
| `frontend/src/economy/us_figures.json` | Ten years of US prices, jobs and pay with the calculated weights of the parts ([[D-144 Options desk, rates and the world\|D-144]]): US Bureau of Labor Statistics, made by scripts/us_prices.py |
| `frontend/src/economy/useResults.ts` | Results of past calendar events, for the calendar in the News tab and the terminal's ECO ([[D-126 World economy from official sources\|D-126]]) |

### World map and ships

| File | Purpose |
|---|---|
| `frontend/src/world/draw.ts` | Signs on top of the globe and the flat map ([[D-144 Options desk, rates and the world\|D-144]]): lanes, straits, storms, earthquakes, ports, ships |
| `frontend/src/world/earth.ts` | Sun and flat map for the world page ([[D-144 Options desk, rates and the world\|D-144]]) |
| `frontend/src/world/events.ts` | Storms and earthquakes ([[D-144 Options desk, rates and the world\|D-144]]): why a port, a pipeline or a chip factory may stand still tomorrow |
| `frontend/src/world/lanes.json` | The sea lanes of the world page ([[D-144 Options desk, rates and the world\|D-144]]): calculated by scripts/sea_lanes.py, not measured traffic |
| `frontend/src/world/load.ts` | Asks for the world page's data ([[D-144 Options desk, rates and the world\|D-144]]): this browser itself, from open addresses, only while a page shows it |
| `frontend/src/world/pictures.ts` | Satellite pictures ([[D-144 Options desk, rates and the world\|D-144]]): the whole earth from NASA's open picture service, single ports from Sentinel-2 |
| `frontend/src/world/ships.ts` | Ships in the Baltic Sea right now ([[D-144 Options desk, rates and the world\|D-144]]), from the open radio stations of Finland's traffic agency |
| `frontend/src/world/straits.ts` | Straits and canals ([[D-144 Options desk, rates and the world\|D-144]]): how many ships and tankers pass, from the IMF's PortWatch |
| `frontend/src/world/tiff.ts` | Reads a part of a large satellite picture ([[D-144 Options desk, rates and the world\|D-144]]) |
| `frontend/src/world/view.ts` | The words after GLOB ([[D-144 Options desk, rates and the world\|D-144]]): what the page shows can be typed, kept in a saved view and linked to |

### Live data

| File | Purpose |
|---|---|
| `frontend/src/live/alarms.ts` | Price alarms ([[D-108 Drawings alarms shortcuts setups\|D-108]]): "tell me when SOL reaches 180" |
| `frontend/src/live/allMarkets.ts` | Every market at once, live ([[D-123 Terminal with a command line\|D-123]]): price, change, range, volume, mark price and funding of all perpetuals, for the watchlist, the rankings and the description page |
| `frontend/src/live/budget.ts` | What this page may still ask Binance ([[F-117 Too many requests and no brake\|F-117]]) |
| `frontend/src/live/coinFacts.ts` | How many coins exist ([[D-125 Coin pages and comparisons\|D-125]]): circulating, total and maximum supply from CoinLore's free public data |
| `frontend/src/live/conditions.ts` | Condition alerts, the rules (OBRIUM item 7, [[D-174 How condition alerts decide\|D-174]]) |
| `frontend/src/live/dailyStore.ts` | Something of many markets, loaded at a limited pace: daily candles for the screener ([[D-128 Screener, news search, notes and files\|D-128]]) and the price at the last close for NITE ([[D-145 Every market, and the exchange behind it\|D-145]]) |
| `frontend/src/live/derivFeed.ts` | Funding, forced orders (liquidations) and open interest of one Binance perpetual, for condition alerts ([[D-176 Alerts on funding, open interest and liquidations\|D-176]]) |
| `frontend/src/live/footprintGolden.json` | Expected footprint numbers for the tests, made by the Python engine |
| `frontend/src/live/footprintLive.ts` | Live footprint ([[D-109 Live footprint\|D-109]]): the server's footprint is the starting point, and every trade from Binance's aggregated-trade stream that came after it is added to the bars in the browser, so the newest candle fills in tick by tick instead of on each reload |
| `frontend/src/live/health.ts` | Whether the data on screen is current (OBRIUM item 2) |
| `frontend/src/live/oneMarket.ts` | Facts about one market for the terminal's pages ([[D-123 Terminal with a command line\|D-123]]): best bid and ask as they change, open interest, funding payments and the share of long accounts |
| `frontend/src/live/prices.ts` | Live prices for the top bar and the browser tab ([[D-107 Chart style and live prices\|D-107]]): every trade as it happens, and Binance's mini-ticker (every 2 to 3 seconds) for the change over 24 hours ([[D-123 Terminal with a command line\|D-123]]) |
| `frontend/src/live/recorderHistory.ts` | The recorder's saved order book, read into the heatmap's columns (OBRIUM item 4) |
| `frontend/src/live/recorderSettings.ts` | Where the user's own recorder answers (OBRIUM item 4) |
| `frontend/src/live/signals.ts` | Entry signals of the user's Builder strategies for condition alerts, asked once per closed candle (OBRIUM item 7) |
| `frontend/src/live/splits.ts` | Stock splits ([[D-146 Splits and payments count everywhere\|D-146]]): older prices converted, so that a split does not look like a crash |
| `frontend/src/live/tickers24h.ts` | Prices and 24-hour change for every market at once ([[D-108 Drawings alarms shortcuts setups\|D-108]]), for the market search |
| `frontend/src/live/watch.ts` | Condition alerts while the page is open (OBRIUM item 7, [[D-175 Condition alerts in the bell panel\|D-175]]): what is saved, which data each rule needs, and one pass of the rules (live/conditions.ts) over what the feeds hold |

### News

| File | Purpose |
|---|---|
| `frontend/src/news/classify.ts` | Which headlines count as major market news, and what they may affect ([[D-101 News tab and alerts\|D-101]]) |
| `frontend/src/news/countries.ts` | Which headlines are about which country ([[D-140 A globe, depth and quiet skies\|D-140]]): the country's name, the word for its people, its capital and its central bank |
| `frontend/src/news/feed.ts` | Newsroom headlines as they are posted ([[D-101 News tab and alerts\|D-101]]): the newsrooms' own public accounts on the Bluesky network, read by the visitor's browser |
| `frontend/src/news/globe.ts` | The News globe ([[D-140 A globe, depth and quiet skies\|D-140]]): a lit sphere drawn with WebGL 2, no library |
| `frontend/src/news/moves.ts` | Sudden price moves ([[D-101 News tab and alerts\|D-101]]): prices often jump minutes before the first headline ([[F-073 Newsroom posts are live and free but later than the price\|F-073]]), so a jump is an alert of its own |
| `frontend/src/news/names.ts` | More names in headlines and the contracts they belong to ([[D-145 Every market, and the exchange behind it\|D-145]]): companies, metals, energy and currencies |
| `frontend/src/news/rank.ts` | The order of the headlines and the words the owner does not want to see (brief item 39) |
| `frontend/src/news/search.ts` | Searching headlines ([[D-128 Screener, news search, notes and files\|D-128]]): words, "exact phrases", OR, -without, from:newsroom, from:official |
| `frontend/src/news/world.json` | Country shapes for the News globe ([[D-140 A globe, depth and quiet skies\|D-140]]): Natural Earth via world-atlas, made by scripts/world_map.mjs |

### Charts

| File | Purpose |
|---|---|
| `frontend/src/chart/anchoredVwap.ts` | Volume-weighted average price from a candle the user chose (OBRIUM item 21): sum of price × volume ÷ sum of volume |
| `frontend/src/chart/backing.ts` | What lies behind a chart's drawings ([[D-193 The terminal is an empty desktop with windows\|D-193]]): filled under volume bars, footprint cells and profiles, so that grid lines stop at them instead of running through |
| `frontend/src/chart/bubbles.ts` | Large trades as circles on the candles (brief item 25) |
| `frontend/src/chart/cvd.ts` | Cumulative volume delta (the CVD window): bought minus sold of each candle, added up |
| `frontend/src/chart/dayLayer.ts` | Two layers for whole days on the price chart ([[D-144 Options desk, rates and the world\|D-144]]) |
| `frontend/src/chart/drawShapes.ts` | The shape of a drawing in pixels ([[D-122 Clickable drawings and a tool catalogue\|D-122]]): lines, filled areas and texts |
| `frontend/src/chart/drawTools.ts` | The catalogue of drawing tools ([[D-108 Drawings alarms shortcuts setups\|D-108]], [[D-121 Chart names and one floating drawing bar\|D-121]], [[D-122 Clickable drawings and a tool catalogue\|D-122]]): what each is called, how it is placed and what can be changed later |
| `frontend/src/chart/drawbar.ts` | The floating drawing bar ([[D-121 Chart names and one floating drawing bar\|D-121]]): one bar for every chart of the Chart tab |
| `frontend/src/chart/drawings.ts` | Drawings on the candle chart ([[D-108 Drawings alarms shortcuts setups\|D-108]], [[D-121 Chart names and one floating drawing bar\|D-121]], [[D-122 Clickable drawings and a tool catalogue\|D-122]]): storage, selection, undo, and the layer that paints them |
| `frontend/src/chart/flow.ts` | Where footprint data is missing (OBRIUM item 3): lines break there, and the candles are hatched |
| `frontend/src/chart/footprintSettings.ts` | The footprint's boxes ([[D-171 Footprint and heatmap have their own boxes\|D-171]]): which cells are drawn, what is written in them, what counts as an imbalance and how they are coloured |
| `frontend/src/chart/footprintShapes.ts` | The geometry of a footprint candle (W4, [[D-179 Footprint cell shapes, candle profile and value area\|D-179]]): cell shapes, the profile beside it and its value area |
| `frontend/src/chart/glide.ts` | Fluid live charts ([[D-123 Terminal with a command line\|D-123]], [[D-124 Market monitor and fluid charts\|D-124]]) |
| `frontend/src/chart/gridLayer.ts` | The chart's own grid lines ([[D-200 Profiles reach as far as chosen, grid lines stop at bars\|D-200]]), drawn when a thickness or a spacing was chosen that the chart library has no setting for |
| `frontend/src/chart/heatSettings.ts` | The live heatmap's boxes ([[D-171 Footprint and heatmap have their own boxes\|D-171]]): what counts as bright, the colours, the quotes, the trades, the book and the opening view |
| `frontend/src/chart/indicatorSettings.ts` | The boxes of each indicator ([[D-170 Each indicator has its own boxes for calculation and drawing\|D-170]]), made from its parameters and what it draws: how it is calculated, its shape, one box for every line, the histogram and the levels |
| `frontend/src/chart/intervals.ts` | Timeframes, including the ones typed in (brief item 23) |
| `frontend/src/chart/keepFitted.ts` | Shows the whole history of a small chart, and keeps showing it when the chart gets a new size ([[D-142 High volume nodes and heavy absorption\|D-142]]): the chart library keeps the bar width instead, which left half of an enlarged panel empty |
| `frontend/src/chart/keyLevels.ts` | Automatic key levels (OBRIUM item 22), one value per candle so that no level is shown before it was known |
| `frontend/src/chart/labels.ts` | Names beside points without covering each other ([[D-145 Every market, and the exchange behind it\|D-145]]) |
| `frontend/src/chart/liquidations.ts` | Forced orders per candle (OBRIUM item 9) |
| `frontend/src/chart/look.ts` | Everything that can be changed about how a chart looks ([[D-168 Every chart setting is declared once and opens in its own box\|D-168]]) |
| `frontend/src/chart/older.ts` | Older candles, loaded as the chart is scrolled left (brief item 24) |
| `frontend/src/chart/recordedLiq.ts` | Forced orders from the owner's recorder (brief item 9), so the pane starts with history |
| `frontend/src/chart/relief.ts` | Surfaces in three dimensions ([[D-144 Options desk, rates and the world\|D-144]]): one WebGL 2 painter for every surface in the app, no library |
| `frontend/src/chart/replay.ts` | Replaying past candles one at a time, with practice trades that are kept apart from the journal (brief item 19) |
| `frontend/src/chart/safeUpdate.ts` | Adds a live value to a chart; a value older than the last one is skipped instead of raising an error ([[F-076 Black screen when adding indicators\|F-076]]) |
| `frontend/src/chart/setups.ts` | Chart setups ([[D-108 Drawings alarms shortcuts setups\|D-108]]): a timeframe, a chart style and a set of indicators saved under a name and applied to a chart in one click |
| `frontend/src/chart/shortcuts.ts` | Single-key shortcuts of the chart, which the user can change (customisation C5) |
| `frontend/src/chart/sky.ts` | Quiet moving backgrounds behind the price charts ([[D-140 A globe, depth and quiet skies\|D-140]]): a night sky, an aurora, slow constellations and a deep field of stars flying past |
| `frontend/src/chart/snap.ts` | Where a window of the desktop opens, and the places it can be dropped into for one to six windows |
| `frontend/src/chart/stage.ts` | The empty start screen of Charts and Terminal (W1, [[D-177 The empty start screen\|D-177]]): what it shows, set in boxes like a chart's, and the user's own picture or video, which stays in this browser |
| `frontend/src/chart/style.ts` | How a candle chart looks ([[D-107 Chart style and live prices\|D-107]]): candle style, price scale, crosshair and grid, per chart |
| `frontend/src/chart/takerDelta.ts` | Delta from the exchange's own candles, which say how much of each was bought by the side that took the price (brief item 25): for the perpetual contract and the spot market, and where price and the perpetual's running total disagree |
| `frontend/src/chart/tapeSettings.ts` | The trade-list window's boxes and which trades it lists (W3, [[D-180 A trade-list window\|D-180]]) |
| `frontend/src/chart/templates.ts` | A settings box's choices saved under a name, to be applied again ([[D-181 Settings templates\|D-181]]) |
| `frontend/src/chart/tiles.ts` | Free arrangement of panels ([[D-130 Panels and charts in a free arrangement\|D-130]]): rectangles that always fill the whole area, without gaps or overlaps |
| `frontend/src/chart/trades.ts` | A backtest's trades on the price chart (brief item 14) |
| `frontend/src/chart/useRoom.ts` | The room a drawing has: its width, and a height at which the whole of it is seen without scrolling the panel ([[D-144 Options desk, rates and the world\|D-144]]) |
| `frontend/src/chart/volumeNodes.ts` | High volume nodes and heavy absorption ([[D-142 High volume nodes and heavy absorption\|D-142]]): two order-flow readings, worked out and drawn on the price pane |
| `frontend/src/chart/volumeNodesGolden.json` | Expected HVN and absorption values, made by the chart code; the chart and the engine are both tested against it ([[D-142 High volume nodes and heavy absorption\|D-142]]) |
| `frontend/src/chart/volumeProfile.ts` | Volume profile ([[D-143 Volume at every price and the numbers behind a mark\|D-143]], [[D-161 A volume profile indicator, and profiles on the side you choose\|D-161]]): how much traded at each price, drawn as bars from the left or the right edge of the chart, with the amount in every row |
| `frontend/src/chart/windows.ts` | Floating windows (W2, [[D-178 Floating windows\|D-178]]) |
| `frontend/src/chart/workspaceTabs.ts` | Desktop tabs ([[D-173 Chart tabs and a movable rail\|D-173]], [[D-180 A trade-list window\|D-180]] onwards): several named arrangements of windows |
| `frontend/src/chart/zoneTime.ts` | Charts whose days, months and years begin at midnight of the chosen time zone ([[F-102 Days on the charts began at midnight world time\|F-102]]) |

### Components

| File | Purpose |
|---|---|
| `frontend/src/components/AbsorptionCard.tsx` | The numbers behind a heavy absorption mark ([[D-143 Volume at every price and the numbers behind a mark\|D-143]]), beside the candle under the mouse |
| `frontend/src/components/AlarmCenter.tsx` | Price alarms in the top bar ([[D-108 Drawings alarms shortcuts setups\|D-108]]): a bell with the number of waiting alarms, the list, sound on or off, and a notice when one goes off |
| `frontend/src/components/BacktestModes.tsx` | The Backtest tab: one market, a ranking over many coins ([[D-135 Ranking backtest over the largest coins\|D-135]]), or spot against perpetual ([[D-136 Spot and perpetual as one position\|D-136]]) |
| `frontend/src/components/BackupReminder.tsx` | After two weeks without a copy of what you made (brief item 29) |
| `frontend/src/components/BandChart.tsx` | One year of a weekly figure against what is usual for the season ([[D-144 Options desk, rates and the world\|D-144]]) |
| `frontend/src/components/BesideResults.tsx` | Beside a backtest's figures: buying and holding over the same window (item 15), and the results split up (item 16) |
| `frontend/src/components/ChartPanel.tsx` | One chart window: its own market, timeframe, chart type, gamma, heatmap, indicators and replay |
| `frontend/src/components/ConditionAlerts.tsx` | Condition alerts in the bell's panel (OBRIUM item 7, [[D-175 Condition alerts in the bell panel\|D-175]]): the rules, a form for a new one, and what has fired |
| `frontend/src/components/Connections.tsx` | The window where a user of the empty build connects their own data sources ([[D-195 The shipped build has no data\|D-195]]) |
| `frontend/src/components/CurveChart.tsx` | Chart of yield curves by maturity ([[D-126 World economy from official sources\|D-126]]) |
| `frontend/src/components/DataHealth.tsx` | The indicator in the top bar (OBRIUM item 2): is what is on screen current, and if not, since when |
| `frontend/src/components/DrawCatalogue.tsx` | The list of all drawing tools, to choose what the bar shows ([[D-122 Clickable drawings and a tool catalogue\|D-122]]) |
| `frontend/src/components/DrawIcons.tsx` | Thin line icons of the drawing bar (inline SVG, drawn for this app, no icon library) |
| `frontend/src/components/DrawingBar.tsx` | The floating drawing bar ([[D-122 Clickable drawings and a tool catalogue\|D-122]]) |
| `frontend/src/components/DrawingList.tsx` | Every drawing of the market in front: hide, lock or delete each one (brief item 40) |
| `frontend/src/components/DrawingOptions.tsx` | Colour, width, text and delete for a chosen drawing ([[D-122 Clickable drawings and a tool catalogue\|D-122]]) |
| `frontend/src/components/EventLab.tsx` | "One condition" of the Research window ([[D-147 One condition, every case\|D-147]]): what followed every time a condition came true, against any other moment |
| `frontend/src/components/FieldChart.tsx` | Strikes over time behind the price: strips for strength, lines for levels, candles in front ([[D-144 Options desk, rates and the world\|D-144]]) |
| `frontend/src/components/ForwardTest.tsx` | Forward tests beside the backtest (brief item 13) |
| `frontend/src/components/GammaPanel.test.ts` | Tests: gamma display |
| `frontend/src/components/Guard.tsx` | Keeps a fault in one panel from taking the page down |
| `frontend/src/components/LabCharts.tsx` | Charts of the edge lab ([[D-147 One condition, every case\|D-147]], [[D-148 Many ideas at once and what luck shows\|D-148]]): the way after a case, what luck gives, and all ideas against luck |
| `frontend/src/components/LabMarkets.tsx` | Further markets for a test in the edge lab ([[D-147 One condition, every case\|D-147]]): the more markets show the same thing, the less it is luck in one of them |
| `frontend/src/components/LinesChart.tsx` | Several lines over time on one scale ([[D-125 Coin pages and comparisons\|D-125]]) |
| `frontend/src/components/LockedTests.tsx` | The locked tests under "One condition" ([[D-156 A locked test counts only what came after it\|D-156]]): check later what came after the day a rule was fixed |
| `frontend/src/components/LookBoxes.tsx` | Small boxes that change a chart ([[D-168 Every chart setting is declared once and opens in its own box\|D-168]]): one box per thing, further boxes for its parts, all made from a Model (chart/look.ts) |
| `frontend/src/components/MutedWords.tsx` | Words that hide a headline everywhere, typed with commas between them (brief item 39) |
| `frontend/src/components/NewsTab.tsx` | News tab: headlines, and the notices on every tab ([[D-101 News tab and alerts\|D-101]], [[D-128 Screener, news search, notes and files\|D-128]]) |
| `frontend/src/components/NumberBox.tsx` | The box beside a slider ([[D-193 The terminal is an empty desktop with windows\|D-193]]): what is typed here may go past the slider's end |
| `frontend/src/components/PriceStrip.tsx` | Live prices in the top bar ([[D-107 Chart style and live prices\|D-107]]) |
| `frontend/src/components/RankingBacktest.tsx` | Backtest of a ranking over many coins ([[D-135 Ranking backtest over the largest coins\|D-135]]): rank, hold the top and the bottom, rebalance |
| `frontend/src/components/RecorderHistory.tsx` | Reads the order book the user's own recorder saved into the heatmap (OBRIUM item 4) |
| `frontend/src/components/ReplayBar.tsx` | Replay (brief item 19): pick a day, then step or play through its candles |
| `frontend/src/components/ResearchLog.tsx` | Rule lock and trial counter on screen ([[D-134 One research log counts every try\|D-134]]): one line where a rule is run, and the whole log in the Robustness window |
| `frontend/src/components/ResearchModes.tsx` | The Research tab: one measure ([[D-081 Signal lab method\|D-081]]), one condition ([[D-147 One condition, every case\|D-147]]) or many ideas at once ([[D-148 Many ideas at once and what luck shows\|D-148]]) |
| `frontend/src/components/RotationChart.tsx` | Who is strong and who is gaining ([[D-145 Every market, and the exchange behind it\|D-145]]): one point per market with its way of the last weeks |
| `frontend/src/components/ScanLab.tsx` | "Many ideas at once" of the Research tab ([[D-148 Many ideas at once and what luck shows\|D-148]]): over a hundred known ideas on the same prices, against what luck alone shows |
| `frontend/src/components/ShortcutKeys.tsx` | The list of keys, each changeable (customisation C5) |
| `frontend/src/components/Spark.tsx` | A small line without scales: the shape of the past, beside a number that says the rest |
| `frontend/src/components/StackChart.tsx` | Bars made of parts, with the sum as a line ([[D-144 Options desk, rates and the world\|D-144]]) |
| `frontend/src/components/Stage.tsx` | The empty desktop ([[D-177 The empty start screen\|D-177]], [[D-193 The terminal is an empty desktop with windows\|D-193]]): only the user's background and words |
| `frontend/src/components/SurfaceChart.tsx` | Volatility surface that can be turned ([[D-127 Options and stress tests in the browser\|D-127]]) |
| `frontend/src/components/Tiles.tsx` | Panels that can be moved and resized freely ([[D-130 Panels and charts in a free arrangement\|D-130]]), used by the Chart tab and the Terminal |
| `frontend/src/components/TradeChart.tsx` | The run's candles with its trades marked; the chosen trade has its entry, stop and target drawn and is in view (item 14) |
| `frontend/src/components/TradeTapePanel.tsx` | The trade-list window (W3, [[D-180 A trade-list window\|D-180]]): every trade as it happens, set up in boxes |
| `frontend/src/components/TwoLegBacktest.tsx` | Backtest of a hedged trade ([[D-136 Spot and perpetual as one position\|D-136]]): buy the coin, short its perpetual, collect the funding |
| `frontend/src/components/WindowTools.tsx` | A window's settings and status line ([[D-193 The terminal is an empty desktop with windows\|D-193]]): a page hands its controls to the drawer behind the gear at the bottom left, and its status to the line beside it |
| `frontend/src/components/WorldClocks.tsx` | Local time in the large trading cities ([[D-144 Options desk, rates and the world\|D-144]]), bright by day and faint once the sun is down there |
| `frontend/src/components/WorldGlobe.tsx` | The globe above the headlines ([[D-140 A globe, depth and quiet skies\|D-140]]) and on the world page ([[D-144 Options desk, rates and the world\|D-144]]): turn it, zoom it, click a country |
| `frontend/src/components/WorldMap.tsx` | The same world laid flat ([[D-144 Options desk, rates and the world\|D-144]]): drag to move, scroll to zoom, down to 60 metres to a pixel |
| `frontend/src/components/XYChart.tsx` | Lines over any scale: profit by price, volatility by strike ([[D-127 Options and stress tests in the browser\|D-127]]) |
| `frontend/src/components/ZonePicker.tsx` | The time zone of every time in the app: shows the zone's short name and city, and finds any zone by typing (brief item 33) |

### Legal texts

| File | Purpose |
|---|---|
| `frontend/src/legal/docs/01-overview.legal` | [[LT 01 Overview]] |
| `frontend/src/legal/docs/02-imprint.legal` | [[LT 02 Imprint]] |
| `frontend/src/legal/docs/03-terms.legal` | [[LT 03 Terms of use]] |
| `frontend/src/legal/docs/04-risk.legal` | [[LT 04 Risk and no advice]] |
| `frontend/src/legal/docs/05-hypothetical.legal` | [[LT 05 Hypothetical performance]] |
| `frontend/src/legal/docs/06-privacy.legal` | [[LT 06 Privacy policy]] |
| `frontend/src/legal/docs/07-storage.legal` | [[LT 07 Browser storage]] |
| `frontend/src/legal/docs/08-data-sources.legal` | [[LT 08 Data sources]] |
| `frontend/src/legal/docs/09-licences.legal` | [[LT 09 Open-source licences]] |
| `frontend/src/legal/docs/10-trademarks.legal` | [[LT 10 Trademarks]] |
| `frontend/src/legal/docs/11-accessibility.legal` | [[LT 11 Accessibility]] |

### Interface, other

| File | Purpose |
|---|---|
| `frontend/api/energy.js` | The US energy agency's newest weekly figures for the website ([[D-144 Options desk, rates and the world\|D-144]]); reached as /feeds/energy.json |
| `frontend/src/App.tsx` | The page itself: tabs, top bar, settings and the command line |
| `frontend/src/academy.test.ts` | Tests: academy lessons; courses ([[D-104 One course per topic\|D-104]]); lesson format; chart demonstrations; indicator helpers; footprint demonstrations |
| `frontend/src/academyCommand.test.ts` | "x academy" on the function bar opens the lesson of that page ([[D-193 The terminal is an empty desktop with windows\|D-193]]) |
| `frontend/src/account/AccountGate.tsx` | The way in ([[D-138 Accounts and a start page\|D-138]]): sign in or create an account, then the app |
| `frontend/src/account/Orbit.tsx` | The earth in black and white, turning slowly behind the way in and the start page ([[D-140 A globe, depth and quiet skies\|D-140]]) |
| `frontend/src/account/StartPage.tsx` | The start page ([[D-138 Accounts and a start page\|D-138]]): choose where to go |
| `frontend/src/account/account.css` | The way in and the start page ([[D-138 Accounts and a start page\|D-138]]) |
| `frontend/src/account/arrival.ts` | What the one address opens ([[D-198 The main address presents or opens the app\|D-198]]): somebody signed out sees the page that presents OBRIUM, somebody signed in the app |
| `frontend/src/account/auth.test.ts` | Tests: accounts ([[D-138 Accounts and a start page\|D-138]]); the three places ([[D-138 Accounts and a start page\|D-138]]) |
| `frontend/src/account/auth.ts` | Accounts ([[D-138 Accounts and a start page\|D-138]]): create one, sign in, stay signed in, sign out, choose a new password |
| `frontend/src/account/places.ts` | The three places of the app ([[D-138 Accounts and a start page\|D-138]]) and which tabs belong to each |
| `frontend/src/alertsReplay.test.ts` | Item 7's "each type has a test ... and no alert fires twice for one event": messages in the exchange's format, made up here (its data may not be republished), go through the real feed code, every message delivered twice, and the rule is checked every second as |
| `frontend/src/anchoredVwap.test.ts` | Tests: anchored VWAP |
| `frontend/src/appearance.test.ts` | Tests: appearance |
| `frontend/src/arrival.test.ts` | What the one address opens ([[D-198 The main address presents or opens the app\|D-198]]): the page that presents OBRIUM, or the app |
| `frontend/src/assets.ts` | What the contracts on stocks, funds, metals, energy and currencies follow ([[D-145 Every market, and the exchange behind it\|D-145]]): a readable name, a sector and, for funds that multiply a daily move, what they follow and how many times |
| `frontend/src/backing.test.ts` | Grid lines stop at volume bars, profiles and footprint cells ([[D-193 The terminal is an empty desktop with windows\|D-193]]) |
| `frontend/src/beyond.test.ts` | Typed numbers may go past a slider's end, and the footprint profile can be made much wider ([[D-193 The terminal is an empty desktop with windows\|D-193]]) |
| `frontend/src/bubbles.test.ts` | Tests: large trades |
| `frontend/src/budget.test.ts` | Tests: what the page may still ask Binance ([[F-117 Too many requests and no brake\|F-117]]); the metered fetch |
| `frontend/src/builder.test.ts` | Tests: strategy builder helpers |
| `frontend/src/chartPolish.test.ts` | Brief item 40: favourite markets on top of the search, a market laid over the chart, and a list of drawings |
| `frontend/src/chartStyle.test.ts` | Tests: chart style ([[D-107 Chart style and live prices\|D-107]]); live prices ([[D-107 Chart style and live prices\|D-107]]) |
| `frontend/src/colourAlone.test.ts` | Brief item 41: a buy and a sell are never told apart by colour alone |
| `frontend/src/columns.test.ts` | Tests: columns a table leaves out |
| `frontend/src/columns.ts` | Choosing which columns a table shows (customisation C5): right-click a heading |
| `frontend/src/conditions.test.ts` | Tests: alert rules |
| `frontend/src/connections.test.ts` | The empty build asks nothing of a source that is not connected ([[D-195 The shipped build has no data\|D-195]]) |
| `frontend/src/connections.ts` | Which data sources this build may talk to |
| `frontend/src/costs.test.ts` | Tests: gross, costs and net side by side |
| `frontend/src/cumDelta.test.ts` | Cumulative delta for condition alerts ([[D-182 Cumulative delta alerts\|D-182]]): bought minus sold since midnight UTC, from the exchange's candles |
| `frontend/src/cvd.test.ts` | The running total behind the CVD window |
| `frontend/src/datasets.test.ts` | Tests: data as files |
| `frontend/src/dayLayer.test.ts` | Tests: the range that options expected ([[D-144 Options desk, rates and the world\|D-144]]); time quarters ([[D-144 Options desk, rates and the world\|D-144]]) |
| `frontend/src/derivFeed.test.ts` | Tests: funding, liquidations and open interest |
| `frontend/src/desk.test.ts` | The desktop: a main desktop that starts empty, saved desktops that keep themselves, at most six windows, and what was stored before |
| `frontend/src/drawBar.test.ts` | Tests: drawing bar settings; drawing tools; clicking drawings ([[D-122 Clickable drawings and a tool catalogue\|D-122]]); chart names ([[D-121 Chart names and one floating drawing bar\|D-121]]); nothing hides behind the bar or the options ([[D-122 Clickable drawings and a tool catalogue\|D-122]]) |
| `frontend/src/economy.test.ts` | Tests: economies ([[D-126 World economy from official sources\|D-126]]); economic calculations; answers of the sources; US figures: asked rarely; what inflation is made of ([[D-144 Options desk, rates and the world\|D-144]]); results of past events and more |
| `frontend/src/edge.test.ts` | Tests: SEAS; LEAD; LIKE; PAIR |
| `frontend/src/entry.ts` | The first script of the site ([[D-198 The main address presents or opens the app\|D-198]]): it loads the page that presents OBRIUM, or the app, never both |
| `frontend/src/errorLog.test.ts` | Tests: error log |
| `frontend/src/errorLog.ts` | A log of what went wrong, kept in this browser only, so a fault can be looked at later (OBRIUM item 30) |
| `frontend/src/everyMarket.data.json` | Opening hours, that schedule and the splits for the interface tests; written by scripts/home_hours.py --test-data ([[D-145 Every market, and the exchange behind it\|D-145]]) |
| `frontend/src/everyMarket.test.ts` | Tests: when the exchange behind a contract is open ([[D-145 Every market, and the exchange behind it\|D-145]]); share splits ([[D-146 Splits and payments count everywhere\|D-146]]); dividends ([[D-146 Splits and payments count everywhere\|D-146]]); nights and sessions ([[D-145 Every market, and the exchange behind it\|D-145]]); who is strong ([[D-145 Every market, and the exchange behind it\|D-145]]); names, classes and lists ([[D-145 Every market, and the exchange behind it\|D-145]]) |
| `frontend/src/exposure.test.ts` | Tests: what open options mean for those who hedge them ([[D-144 Options desk, rates and the world\|D-144]]) |
| `frontend/src/field.test.ts` | Tests: the gamma field ([[D-144 Options desk, rates and the world\|D-144]]) |
| `frontend/src/fixedProfile.test.ts` | Tests: fixed range volume profile |
| `frontend/src/flowLine.test.ts` | Tests: lines over footprint bars |
| `frontend/src/fonts.test.ts` | Tests: chosen fonts |
| `frontend/src/footprintColumns.test.ts` | Footprint columns, single prints and volume clusters (the workspace wish, W4) |
| `frontend/src/footprintLive.test.ts` | Tests: live footprint ([[D-109 Live footprint\|D-109]]) |
| `frontend/src/footprintSettings.test.ts` | Tests: footprint and heatmap settings |
| `frontend/src/footprintShapes.test.ts` | Footprint cell shapes, the profile beside a candle and its value area (W4, [[D-179 Footprint cell shapes, candle profile and value area\|D-179]]) |
| `frontend/src/forward.test.ts` | Locked tests: which candles count, what is kept and what the words say |
| `frontend/src/forward.ts` | Locked tests ([[D-156 A locked test counts only what came after it\|D-156]]): a condition, its direction and the moment they were fixed |
| `frontend/src/forwardRun.test.ts` | Tests: a forward test |
| `frontend/src/forwardRun.ts` | Forward tests of a strategy (brief item 13): the rule, its settings and costs are frozen; only trades entered afterwards are counted |
| `frontend/src/glide.test.ts` | Tests: fluid live candles ([[D-123 Terminal with a command line\|D-123]], [[D-124 Market monitor and fluid charts\|D-124]]) |
| `frontend/src/globe.test.ts` | Tests: globe; countries in headlines |
| `frontend/src/gradual.ts` | Long calculations a few milliseconds at a time, so that prices keep moving on the page meanwhile |
| `frontend/src/health.test.ts` | Tests: data health; the trade list's own state (audit: 'not live' above listed trades); gaps in the trade stream |
| `frontend/src/heatmap.test.ts` | Tests: liquidity heatmap ([[D-096 Liquidity heatmap from the order book and Binance's depth archive\|D-096]]) |
| `frontend/src/homeHours.ts` | Is the exchange behind a contract open? ([[D-145 Every market, and the exchange behind it\|D-145]]) The same rules as the engine (src/tradinglab/home_hours.py), from the same file: the engine sends config/home_hours.toml along with the list of markets |
| `frontend/src/indicatorSettings.test.ts` | Tests: every indicator has its own box |
| `frontend/src/intervals.test.ts` | Tests: typed timeframes |
| `frontend/src/keyLevels.test.ts` | Tests: automatic key levels |
| `frontend/src/lab.test.ts` | Tests: numbers in words; one condition; further markets; many ideas |
| `frontend/src/lab.ts` | The edge lab ([[D-147 One condition, every case\|D-147]], [[D-148 Many ideas at once and what luck shows\|D-148]]): one condition, or many ideas at once |
| `frontend/src/layouts.test.ts` | Tests: chart layouts ([[D-097 Multi-chart layouts, indicator panes and resizing\|D-097]]); chart indicators ([[D-097 Multi-chart layouts, indicator panes and resizing\|D-097]]) |
| `frontend/src/legal.test.ts` | Tests: legal texts |
| `frontend/src/levelAlert.test.ts` | Tests: an alert when the price touches a key level; liquidations marked on the price chart |
| `frontend/src/liqPane.test.ts` | Tests: liquidations under the chart |
| `frontend/src/live.test.ts` | Tests: live candles ([[D-099 Live candles and the live screen\|D-099]]); live screen ([[D-099 Live candles and the live screen\|D-099]]); calendar ([[D-100 Event calendar\|D-100]]) |
| `frontend/src/liveHeatmap.test.ts` | Tests: local order book (Binance futures sync rules); heatmap recording; live feed; drawing helpers |
| `frontend/src/logic.test.ts` | Tests: time formatting; number formatting; session shading runs; roll markers; footprint grid; error messages |
| `frontend/src/look.test.ts` | Tests: what can be changed on a chart |
| `frontend/src/main.tsx` | Starts the page and loads the two fonts |
| `frontend/src/netGuard.ts` | The one gate every request passes in the empty build: fetch, XMLHttpRequest (the engine) and WebSocket ([[D-195 The shipped build has no data\|D-195]]) |
| `frontend/src/news.test.ts` | Tests: news rules ([[D-101 News tab and alerts\|D-101]]); news feed ([[D-101 News tab and alerts\|D-101]]); sudden moves ([[D-101 News tab and alerts\|D-101]]) |
| `frontend/src/newsRank.test.ts` | Brief item 39: the chosen market first, then the big news, and words the owner muted are gone |
| `frontend/src/nextTry.ts` | How long to wait after the n-th failure in a row (ms), wherever the app asks a source again by itself: one minute, then three times as long. null: the usual next time (`every`, 0 = none) comes sooner, or it has been tried often enough |
| `frontend/src/older.test.ts` | Tests: older candles |
| `frontend/src/optionFlow.test.ts` | Tests: trades of options ([[D-144 Options desk, rates and the world\|D-144]]); the feed of option trades; the record of the options |
| `frontend/src/options.test.ts` | Tests: option prices ([[D-127 Options and stress tests in the browser\|D-127]]); option chain; positions of several options; the live feed; past volatility; stress tests and more |
| `frontend/src/orderflow.test.ts` | Tests: order-flow selection; builder risk settings (A-01) |
| `frontend/src/outside.test.ts` | Tests: spot against the contract ([[D-152 The spot market next to the contract\|D-152]]); who holds the futures ([[D-151 Futures positions count from their publication\|D-151]]); liquidity and mood ([[D-153 Dollar liquidity counts late\|D-153]] to [[D-155 Attention is read from Wikipedia two days late\|D-155]]) |
| `frontend/src/paths.test.ts` | The Academy's learning paths ([[D-194 The Academy has learning paths\|D-194]]) |
| `frontend/src/phone.test.ts` | Tests: one window at a time on a phone |
| `frontend/src/portfolio.test.ts` | Tests: portfolio display |
| `frontend/src/proTools.test.ts` | Tests: market search prices ([[D-108 Drawings alarms shortcuts setups\|D-108]]); drawings ([[D-108 Drawings alarms shortcuts setups\|D-108]]); price alarms ([[D-108 Drawings alarms shortcuts setups\|D-108]]); chart setups ([[D-108 Drawings alarms shortcuts setups\|D-108]]); one price connection for several users ([[D-108 Drawings alarms shortcuts setups\|D-108]]) |
| `frontend/src/profileMore.test.ts` | Tests: volume profile: the rest of item 20 |
| `frontend/src/profileReach.test.ts` | How far a profile reaches up and down, and the grid lines the chart draws itself ([[D-200 Profiles reach as far as chosen, grid lines stop at bars\|D-200]]) |
| `frontend/src/providers.test.ts` | The data provider the app asks ([[D-196 One shape for data providers\|D-196]]): another one takes Binance's place without the feeds changing |
| `frontend/src/providers/binance.ts` | Binance's USD-M perpetual futures, as the first provider ([[D-196 One shape for data providers\|D-196]]): its addresses and its message formats |
| `frontend/src/providers/index.ts` | The provider the app's market data comes from ([[D-196 One shape for data providers\|D-196]]) |
| `frontend/src/providers/types.ts` | What the app asks of a market-data provider ([[D-196 One shape for data providers\|D-196]]) |
| `frontend/src/quant.test.ts` | Tests: quant track formulas and exercises ([[D-110 Quant track with Python exercises\|D-110]]) |
| `frontend/src/quiet.test.ts` | A market nobody trades is not a dead connection ([[F-114 A quiet market was called not live\|F-114]]): Coca-Cola at Christmas sends no trade, no quote and no 24-hour figure for minutes |
| `frontend/src/ranking.test.ts` | Tests: ranking backtest form; two-leg backtest form |
| `frontend/src/readability.test.ts` | Brief item 34: nothing under 12 px, and text that can be read (WCAG AA, 4.5 to 1) in every theme |
| `frontend/src/recordedLiq.test.ts` | Tests: liquidations the recorder kept |
| `frontend/src/recorderHistory.test.ts` | Reading the recorder's saved order book into the heatmap (OBRIUM item 4) |
| `frontend/src/referencePrice.test.ts` | Tests: the reference price of the hedging screens |
| `frontend/src/relief.test.ts` | Tests: surfaces in three dimensions ([[D-144 Options desk, rates and the world\|D-144]]) |
| `frontend/src/reorder.ts` | Dragging things into another order ([[D-173 Chart tabs and a movable rail\|D-173]]): the pure moves, and pointer handlers that leave ordinary clicks alone |
| `frontend/src/replay.test.ts` | Tests: replaying the past |
| `frontend/src/research.test.ts` | Tests: signal research |
| `frontend/src/robustness.test.ts` | Tests: robustness display |
| `frontend/src/room.test.ts` | Tests: the height of a large drawing in a panel ([[D-144 Options desk, rates and the world\|D-144]]) |
| `frontend/src/screener.test.ts` | Tests: the screener ([[D-128 Screener, news search, notes and files\|D-128]]); loading many markets; searching the news ([[D-128 Screener, news search, notes and files\|D-128]]); notes ([[D-128 Screener, news search, notes and files\|D-128]]); saving to files ([[D-128 Screener, news search, notes and files\|D-128]]) |
| `frontend/src/shortcuts.test.ts` | Tests: keyboard shortcuts the user can change |
| `frontend/src/signals.test.ts` | Tests: Builder strategy signals for alerts |
| `frontend/src/sizing.test.ts` | Tests: position size |
| `frontend/src/snap.test.ts` | The places a window can be dropped into, for each number of open windows (the owner's desktop, item 12) |
| `frontend/src/stage.test.ts` | The empty start screens of Charts and Terminal ([[D-177 The empty start screen\|D-177]]) |
| `frontend/src/styles.css` | All styles; colours come from theme.ts ([[D-084 Interface design - dark, Obsidian layout, Binance accents\|D-084]], [[D-087 Layout templates and colour customisation\|D-087]]) |
| `frontend/src/symbolFavourites.ts` | The markets the owner starred in the search (brief item 40) |
| `frontend/src/sync.test.ts` | Tests: sync to the own recorder |
| `frontend/src/sync.ts` | The backup file, encrypted here and kept on the owner's own recorder (brief item 29) |
| `frontend/src/takerDelta.test.ts` | Tests: delta from the exchange's candles; the spot and perpetual pane |
| `frontend/src/tapeList.test.ts` | The trade-list window (W3, [[D-180 A trade-list window\|D-180]]): which trades are listed, merged and marked |
| `frontend/src/tapeMarket.test.ts` | Tests: the smallest trade shown is remembered for each market |
| `frontend/src/templates.test.ts` | Named templates of a settings box ([[D-181 Settings templates\|D-181]]) |
| `frontend/src/terminal.test.ts` | Tests: the list of functions ([[D-123 Terminal with a command line\|D-123]]); very small prices ([[F-085 Coins with tiny prices showed zero\|F-085]]); asking a source again after it failed; the command line; panels; watchlists ([[D-124 Market monitor and fluid charts\|D-124]]) and more |
| `frontend/src/tickers.test.ts` | Tests: ticker search |
| `frontend/src/tiles.test.ts` | Tests: free arrangement of panels ([[D-130 Panels and charts in a free arrangement\|D-130]]) |
| `frontend/src/timeframes.test.ts` | Tests: timeframes and live windows |
| `frontend/src/topbar.test.ts` | Tests: what the top bar shows; row height of tables |
| `frontend/src/tradeChart.test.ts` | Tests: trades on a chart |
| `frontend/src/trials.test.ts` | Tests: research log |
| `frontend/src/trials.ts` | The research log ([[D-134 One research log counts every try\|D-134]]): every different rule tested in the Research tab, Backtest, Optimize, Portfolio and Robustness, per research question |
| `frontend/src/usCurve.test.ts` | The US Treasury has no file for a new year until its first trading day ([[D-201 A new year without its yield file\|D-201]]) |
| `frontend/src/vite-env.d.ts` | Types of the build tool |
| `frontend/src/volumeNodes.test.ts` | Tests: high volume nodes ([[D-142 High volume nodes and heavy absorption\|D-142]]); heavy absorption ([[D-142 High volume nodes and heavy absorption\|D-142]]); volume profile ([[D-143 Volume at every price and the numbers behind a mark\|D-143]]); what happened after a mark ([[D-143 Volume at every price and the numbers behind a mark\|D-143]]); chart and builder agree ([[D-142 High volume nodes and heavy absorption\|D-142]]) |
| `frontend/src/volumeProfileView.test.ts` | Tests: volume profile |
| `frontend/src/watch.test.ts` | Tests: watching alerts |
| `frontend/src/welcome.test.ts` | The demos on the page that presents OBRIUM ([[D-199 The page can be tried, not only read\|D-199]]): made-up figures, but the sums on them must be right |
| `frontend/src/welcome/demoData.ts` | Made-up figures for the demos on the page that presents OBRIUM ([[D-199 The page can be tried, not only read\|D-199]]) |
| `frontend/src/welcome/demos.ts` | What moves and can be played with on the page that presents OBRIUM ([[D-199 The page can be tried, not only read\|D-199]]): the background, a footprint to open, fees eating a strategy, and windows to drag |
| `frontend/src/welcome/page.html` | The markup of the page that presents OBRIUM ([[D-197 A page that presents OBRIUM, and a new mark\|D-197]], [[D-198 The main address presents or opens the app\|D-198]]) |
| `frontend/src/welcome/search.ts` | The command bar of the page that presents OBRIUM ([[D-199 The page can be tried, not only read\|D-199]]): which functions a typed text means |
| `frontend/src/welcome/shots/academy-s.webp` | Screenshot of the app for the page that presents it: academy-s |
| `frontend/src/welcome/shots/academy.webp` | Screenshot of the app for the page that presents it: academy |
| `frontend/src/welcome/shots/backtest-s.webp` | Screenshot of the app for the page that presents it: backtest-s |
| `frontend/src/welcome/shots/backtest.webp` | Screenshot of the app for the page that presents it: backtest |
| `frontend/src/welcome/shots/builder-s.webp` | Screenshot of the app for the page that presents it: builder-s |
| `frontend/src/welcome/shots/builder.webp` | Screenshot of the app for the page that presents it: builder |
| `frontend/src/welcome/shots/correlations-s.webp` | Screenshot of the app for the page that presents it: correlations-s |
| `frontend/src/welcome/shots/correlations.webp` | Screenshot of the app for the page that presents it: correlations |
| `frontend/src/welcome/shots/desk-s.webp` | Screenshot of the app for the page that presents it: desk-s |
| `frontend/src/welcome/shots/desk.webp` | Screenshot of the app for the page that presents it: desk |
| `frontend/src/welcome/shots/economy-s.webp` | Screenshot of the app for the page that presents it: economy-s |
| `frontend/src/welcome/shots/economy.webp` | Screenshot of the app for the page that presents it: economy |
| `frontend/src/welcome/shots/footprint-s.webp` | Screenshot of the app for the page that presents it: footprint-s |
| `frontend/src/welcome/shots/footprint.webp` | Screenshot of the app for the page that presents it: footprint |
| `frontend/src/welcome/shots/gamma-s.webp` | Screenshot of the app for the page that presents it: gamma-s |
| `frontend/src/welcome/shots/gamma.webp` | Screenshot of the app for the page that presents it: gamma |
| `frontend/src/welcome/shots/heatmap-s.webp` | Screenshot of the app for the page that presents it: heatmap-s |
| `frontend/src/welcome/shots/heatmap.webp` | Screenshot of the app for the page that presents it: heatmap |
| `frontend/src/welcome/shots/map-s.webp` | Screenshot of the app for the page that presents it: map-s |
| `frontend/src/welcome/shots/map.webp` | Screenshot of the app for the page that presents it: map |
| `frontend/src/welcome/shots/news-s.webp` | Screenshot of the app for the page that presents it: news-s |
| `frontend/src/welcome/shots/news.webp` | Screenshot of the app for the page that presents it: news |
| `frontend/src/welcome/shots/options-s.webp` | Screenshot of the app for the page that presents it: options-s |
| `frontend/src/welcome/shots/options.webp` | Screenshot of the app for the page that presents it: options |
| `frontend/src/welcome/shots/orderbook-s.webp` | Screenshot of the app for the page that presents it: orderbook-s |
| `frontend/src/welcome/shots/orderbook.webp` | Screenshot of the app for the page that presents it: orderbook |
| `frontend/src/welcome/shots/seasons-s.webp` | Screenshot of the app for the page that presents it: seasons-s |
| `frontend/src/welcome/shots/seasons.webp` | Screenshot of the app for the page that presents it: seasons |
| `frontend/src/welcome/shots/surface-s.webp` | Screenshot of the app for the page that presents it: surface-s |
| `frontend/src/welcome/shots/surface.webp` | Screenshot of the app for the page that presents it: surface |
| `frontend/src/welcome/shots/world-s.webp` | Screenshot of the app for the page that presents it: world-s |
| `frontend/src/welcome/shots/world.webp` | Screenshot of the app for the page that presents it: world |
| `frontend/src/welcome/welcome.css` | The page that presents OBRIUM ([[D-197 A page that presents OBRIUM, and a new mark\|D-197]] to [[D-199 The page can be tried, not only read\|D-199]]): black, large type, the app's violet as the one colour |
| `frontend/src/welcome/welcome.ts` | The page that presents OBRIUM ([[D-197 A page that presents OBRIUM, and a new mark\|D-197]] to [[D-199 The page can be tried, not only read\|D-199]]): the command bar, the tour, the gallery and the list of every function |
| `frontend/src/windows.test.ts` | Floating windows (W2, [[D-178 Floating windows\|D-178]]): opening, stacking, moving, resizing, snapping and docking |
| `frontend/src/workspaceTabs.test.ts` | Tests: chart tabs |
| `frontend/src/world.test.ts` | Tests: sun and night; world clocks; the flat map; pictures of the whole earth; satellite files; sea lanes and more |
| `frontend/src/zoneTime.test.ts` | Tests: days of a time zone on the charts ([[F-102 Days on the charts began at midnight world time\|F-102]]) |
| `frontend/src/zones.test.ts` | The time zone of every time in the app: the browser's own by default, any zone by search, remembered (brief item 33) |

### Python

| File | Purpose |
|---|---|
| `src/tradinglab/__init__.py` | OBRIUM: trading research and analysis |
| `src/tradinglab/altdata/__init__.py` | Alternative data (Phase 9): free crypto positioning and volatility data, aligned without look-ahead |
| `src/tradinglab/altdata/archive.py` | Your own long history of open interest and funding ([[D-137 Your own long history\|D-137]]) |
| `src/tradinglab/altdata/cftc.py` | Who holds the futures: the Commitments of Traders reports of the US regulator CFTC ([[D-151 Futures positions count from their publication\|D-151]]) |
| `src/tradinglab/altdata/money.py` | Money, mood and attention: figures from outside the market that move slower than prices ([[D-153 Dollar liquidity counts late\|D-153]] to [[D-155 Attention is read from Wikipedia two days late\|D-155]]). **Dollar liquidity** - what the US central bank holds (New York Fed, SOMA), less the Treasury's account at the Fed (Daily Treasury Statement, fiscaldata.t |
| `src/tradinglab/altdata/spot.py` | The spot market next to the perpetual contract ([[D-152 The spot market next to the contract\|D-152]]): what people buy, beside what they bet on with borrowed money |
| `src/tradinglab/api/__init__.py` | HTTP API and static web UI |
| `src/tradinglab/api/cache_routes.py` | The downloaded data of the engine in the browser (brief item 24) |
| `src/tradinglab/api/economy_routes.py` | US Treasury yields (Phase 40, [[D-126 World economy from official sources\|D-126]]) and US oil and gas (Phase 58, [[D-144 Options desk, rates and the world\|D-144]]) for the terminal |
| `src/tradinglab/api/history_routes.py` | Your own long history of open interest and funding ([[D-137 Your own long history\|D-137]]): which coins are kept, loading, and reading them |
| `src/tradinglab/api/ranking_routes.py` | Ranking backtest endpoints ([[D-135 Ranking backtest over the largest coins\|D-135]]): load the data in short steps, then run |
| `src/tradinglab/api/two_leg_routes.py` | Two-leg backtest endpoints ([[D-136 Spot and perpetual as one position\|D-136]]): load the data in short steps, then run |
| `src/tradinglab/backtest/__init__.py` | Bar-based, event-driven backtesting engine |
| `src/tradinglab/backtest/analysis.py` | Beside a backtest (brief items 15 and 16): buying and holding over the same window, how far each trade went against and for the position, and the results split by when and how the trades were made |
| `src/tradinglab/backtest/payments.py` | What a perpetual contract pays or costs while it is held: funding, and dividends ([[D-146 Splits and payments count everywhere\|D-146]]) |
| `src/tradinglab/backtest/ranking.py` | Ranking backtest over many coins ([[D-135 Ranking backtest over the largest coins\|D-135]]): rank, hold the top and the bottom, rebalance |
| `src/tradinglab/backtest/ranking_data.py` | Data for the ranking backtest: daily candles and funding of every coin that mattered, also delisted ones ([[D-135 Ranking backtest over the largest coins\|D-135]]) |
| `src/tradinglab/backtest/two_legs.py` | Hedged backtest with two legs ([[D-136 Spot and perpetual as one position\|D-136]]): buy the coin on the spot market, short the same amount of its perpetual |
| `src/tradinglab/backtest/two_legs_data.py` | Data for the two-leg backtest ([[D-136 Spot and perpetual as one position\|D-136]]): hourly candles of the spot market, the perpetual and its mark price, and funding |
| `src/tradinglab/builder/__init__.py` | Strategy builder (Phase 7): strategies assembled from a catalogue of indicators and rules |
| `src/tradinglab/builder/volume_nodes.py` | High volume nodes ([[D-142 High volume nodes and heavy absorption\|D-142]]): the price areas where most of the volume of the last bars traded |
| `src/tradinglab/data/__init__.py` | Data layer: adapters, Parquet cache, roll calendar, continuous contracts |
| `src/tradinglab/data/adapters/__init__.py` | Market data adapters. Each one talks to exactly one provider |
| `src/tradinglab/data/history.py` | Local history that is only ever added to: funding, daily candles and open interest per coin ([[D-135 Ranking backtest over the largest coins\|D-135]], [[D-137 Your own long history\|D-137]]) |
| `src/tradinglab/data/keeper.py` | The downloaded market data on this computer: how big it is, a limit, and clearing it (brief item 24) |
| `src/tradinglab/home_hours.py` | When the exchange behind a contract is open ([[D-145 Every market, and the exchange behind it\|D-145]]) |
| `src/tradinglab/options/__init__.py` | Options gamma levels (Phase 4) |
| `src/tradinglab/orderflow/__init__.py` | Order flow: trade-level data and footprints (Phase 3) |
| `src/tradinglab/recorder/__init__.py` | The always-on recorder (OBRIUM item 6, [[D-169 The recorder runs on the user's own machine and writes down its gaps\|D-169]]): keeps public market data on the user's own machine |
| `src/tradinglab/recorder/__main__.py` | Start the recorder: python -m tradinglab.recorder (settings from RECORDER_* variables, see docs/RECORDER.md) |
| `src/tradinglab/recorder/collect.py` | Collects public Binance USD-M futures data and notes every stretch it could not ([[D-169 The recorder runs on the user's own machine and writes down its gaps\|D-169]]) |
| `src/tradinglab/recorder/server.py` | Reading what the recorder keeps: a health page and the history, for the owner only ([[D-169 The recorder runs on the user's own machine and writes down its gaps\|D-169]]) |
| `src/tradinglab/recorder/store.py` | What the recorder keeps: one SQLite file per UTC day, one compressed block per stream and minute ([[D-169 The recorder runs on the user's own machine and writes down its gaps\|D-169]]) |
| `src/tradinglab/research/__init__.py` | Research tools (Phase 9): test whether a signal predicts anything before building a strategy |
| `src/tradinglab/research/events.py` | What followed after a condition came true? An event study, with every formula spelled out ([[D-147 One condition, every case\|D-147]]) |
| `src/tradinglab/research/ideas.py` | The library of ideas for the scan ([[D-148 Many ideas at once and what luck shows\|D-148]]): conditions that are often written about, each as the rules of a Builder condition |
| `src/tradinglab/research/scan.py` | Many ideas at once, and what luck alone would have shown ([[D-148 Many ideas at once and what luck shows\|D-148]]) |
| `src/tradinglab/splits.py` | Stock splits ([[D-146 Splits and payments count everywhere\|D-146]]): older prices converted, so that a split does not look like a crash |

### Python tests

| File | Purpose |
|---|---|
| `tests/data/binance_schedule.json` | Binance's own trading schedule of two weeks in December 2026, to test the opening hours against ([[D-145 Every market, and the exchange behind it\|D-145]]) |
| `tests/test_academy_exercises.py` | Every Academy Python exercise ([[D-110 Quant track with Python exercises\|D-110]]) is checked here, with the same rules as the browser's lab: the solution passes its checks, the starter code does not (an exercise that is solved before the learner types is no exercise), ids are unique, and the checks fini |
| `tests/test_background_loading.py` | [[F-074 Live chart checks fail on main too\|F-074]]: background loading works in short slices, and HTTP errors are never read as data |
| `tests/test_bis_snapshot.py` | The script that makes the stored copy of BIS statistics (scripts/bis_snapshot.py) |
| `tests/test_brand.py` | The product's name (OBRIUM, item 0) and the imprint values from the environment ([[D-159 The imprint comes from the environment\|D-159]]) |
| `tests/test_cftc.py` | CFTC positions ([[D-151 Futures positions count from their publication\|D-151]]): a report may only be used from the moment it was public |
| `tests/test_connection_hosts.py` | The empty build asks a data source for nothing until it is connected ([[D-195 The shipped build has no data\|D-195]]): every outside address has a source |
| `tests/test_dated_futures.py` | Dated futures of crypto coins ([[D-196 One shape for data providers\|D-196]]): listed next to the perpetuals, with their end date and without funding |
| `tests/test_drawdowns.py` | Why the Backtest and Robustness pages showed two different "actual" drawdowns (brief item 17) |
| `tests/test_economy.py` | US Treasury yields and the energy agency's week passed on by the server ([[D-126 World economy from official sources\|D-126]], [[D-144 Options desk, rates and the world\|D-144]]) |
| `tests/test_events.py` | What followed after a condition ([[D-147 One condition, every case\|D-147]]): the cases are the trades of a backtest, and the measure of luck is right |
| `tests/test_fileio.py` | [[F-054 Two requests writing the same file could crash on Windows\|F-054]]: concurrent writers of the same file must not crash on Windows |
| `tests/test_heatmap.py` | Liquidity heatmap (Phase 13, [[D-096 Liquidity heatmap from the order book and Binance's depth archive\|D-096]]): order-book sampling, per-minute storage, archive bands, API |
| `tests/test_history.py` | Older candles on request, and the downloaded data's size limit and clearing (brief item 24) |
| `tests/test_home_hours.py` | Phase 59 ([[D-145 Every market, and the exchange behind it\|D-145]]): when the exchange behind a contract is open, the new markets, and the Builder's measures about them |
| `tests/test_intervals.py` | Weekly, monthly and typed-in timeframes (brief item 23) |
| `tests/test_legal.py` | Public access rules, legal settings and security headers ([[D-091 Legal framework and public access\|D-091]], Notes/Legal LG-32, LG-33) |
| `tests/test_local_history.py` | The user's own long history of open interest and funding ([[D-137 Your own long history\|D-137]]) |
| `tests/test_money.py` | Money, mood and attention ([[D-153 Dollar liquidity counts late\|D-153]] to [[D-155 Attention is read from Wikipedia two days late\|D-155]]): when each figure may be used, and what the measures make of it |
| `tests/test_more_metrics.py` | Buy-and-hold beside a backtest, and the further figures (brief items 15 and 16), worked out by hand |
| `tests/test_number_compare.py` | The rules of the number check (OBRIUM item 30): a figure as shown against the exchange's own |
| `tests/test_other_markets.py` | Another market as a measure ([[D-150 Another market as a measure\|D-150]]): it is loaded over the same window, known at the same close, and checked for look-ahead |
| `tests/test_payments.py` | Funding payments and dividends inside a backtest ([[D-146 Splits and payments count everywhere\|D-146]]) |
| `tests/test_provider_addresses.py` | The app asks for Binance's addresses in one place only, its adapter ([[D-196 One shape for data providers\|D-196]]), so that another can take its place |
| `tests/test_ranking.py` | Ranking backtest and the add-only local history behind it ([[D-135 Ranking backtest over the largest coins\|D-135]]) |
| `tests/test_read_only.py` | OBRIUM analyses only: no code may place, change or cancel an order (rule A6) |
| `tests/test_recorder.py` | The always-on recorder (OBRIUM item 6): storage, gaps, limits and the private read interface |
| `tests/test_scan.py` | Many ideas at once, and what luck alone would have shown ([[D-148 Many ideas at once and what luck shows\|D-148]]) |
| `tests/test_splits.py` | Stock splits: older prices converted, sizes too, and later splits recognised in the candles ([[D-146 Splits and payments count everywhere\|D-146]]) |
| `tests/test_two_legs.py` | Two-leg backtest: spot against the perpetual, with funding, margin and liquidation ([[D-136 Spot and perpetual as one position\|D-136]]) |
| `tests/test_volume_nodes.py` | High volume nodes and heavy absorption ([[D-142 High volume nodes and heavy absorption\|D-142]]): by hand, and against the file the chart's tests use too |

### Scripts

| File | Purpose |
|---|---|
| `scripts/bis_snapshot.py` | Makes the stored copy of the BIS statistics the economy screens use while the BIS cannot be asked ([[D-166 When the BIS is down, a dated copy is shown\|D-166]]) |
| `scripts/condition_study.py` | What the laboratory for conditions says about known ideas: the numbers that the lessons of phase 60 quote ([[D-147 One condition, every case\|D-147]], [[D-148 Many ideas at once and what luck shows\|D-148]]). python scripts/condition_study.py fetch <folder> # hourly candles and payments, about ten minutes: Binance allows only so much a minute py |
| `scripts/depth_study.py` | Tests of claims that the options and economy lessons discuss: the numbers that the lessons of phase 64 quote ([[F-122 What the tests of lesson claims showed\|F-122]]). python scripts/depth_study.py fetch <folder> # public figures, about a minute python scripts/depth_study.py report <folder> Written down on 28 |
| `scripts/edge_pages_study.ts` | What the pages SEAS, LEAD, LIKE and PAIR say over many markets: the numbers that the lessons of phase 60 quote ([[D-149 Hours, leaders, similar times and pairs\|D-149]]) |
| `scripts/edge_study.py` | Year-by-year check of three published edges (trend, momentum, carry) on Binance perpetuals, for the Academy ([[D-133 Documented edges before indicators\|D-133]]). python scripts/edge_study.py fetch <folder> # daily candles, also of delisted coins, and funding (about 30 minutes) python scripts/edge_study.p |
| `scripts/file_list.py` | Completes Notes/Reference/File Catalog.md: every file of the repository that the hand-written part does not name |
| `scripts/find_splits.py` | Looks for stock splits in Binance's candles: python scripts/find_splits.py [first day, e.g. 2026-12-25] ([[D-146 Splits and payments count everywhere\|D-146]]) Prints every split that config/splits.toml does not have yet: what the price was, what it became, how long trading was paused |
| `scripts/forward_study.py` | What the best ideas of one year did in the next: the numbers that the lesson on locked tests quotes ([[D-156 A locked test counts only what came after it\|D-156]]). python scripts/forward_study.py fetch <folder> # candles of ten coins from 2022, about a minute python scripts/forward_study.py report <folder> Written |
| `scripts/home_hours.py` | Checks and renews the opening hours in config/home_hours.toml ([[D-145 Every market, and the exchange behind it\|D-145]]). python scripts/home_hours.py --check # minute by minute against Binance's own schedule of the coming days python scripts/home_hours.py --write 2028 # prints a year's holidays and early clos |
| `scripts/lesson_numbers.py` | Recompute the numbers that the lessons of phase 58 quote ([[D-144 Options desk, rates and the world\|D-144]]), from the sources themselves. python scripts/lesson_numbers.py # everything, about a minute python scripts/lesson_numbers.py quarters # or one of: quarters, range, rates, straits quarters: in whi |
| `scripts/market_study.py` | What the contracts on stocks, metals and energy did so far: the numbers that the lessons of phase 59 quote ([[D-145 Every market, and the exchange behind it\|D-145]]). python scripts/market_study.py fetch <folder> # half-hour candles and funding of every contract, about two minutes python scripts/market_study.p |
| `scripts/money_study.py` | What liquidity, mood and attention showed: the numbers that the lessons of phase 62 quote ([[D-153 Dollar liquidity counts late\|D-153]] to [[D-155 Attention is read from Wikipedia two days late\|D-155]]). python scripts/money_study.py fetch <folder> # daily candles of ten coins and the outside figures, a few minutes python scripts/money_study.py report <f |
| `scripts/number_check.mjs` | Compares the figures on screen with the exchanges' own answers, asked at the same moment (OBRIUM item 30) |
| `scripts/number_compare.mjs` | How the number check (scripts/number_check.mjs) reads a figure off the screen and judges it against the exchange's |
| `scripts/outside_study.py` | What the measures from outside the market's own candles showed: the numbers that the lessons of phase 61 quote ([[D-150 Another market as a measure\|D-150]] to [[D-152 The spot market next to the contract\|D-152]]). python scripts/outside_study.py fetch <folder> # two years of hours of twelve coins with their spot candles, about ten minutes pyth |
| `scripts/ranking_universe.py` | Writes config/ranking_universe.json: which coins were among the largest in each month, also those delisted since ([[D-135 Ranking backtest over the largest coins\|D-135]]). python scripts/ranking_universe.py <folder> # the folder made by `scripts/edge_study.py fetch` The ranking backtest needs this list becaus |
| `scripts/sea_lanes.py` | Calculate the sea lanes drawn on the globe ([[D-144 Options desk, rates and the world\|D-144]]): the shortest way by water between large ports, through the straits. python scripts/sea_lanes.py # writes frontend/src/world/lanes.json The lanes are our own calculation on the app's own world map (Natural Ear |
| `scripts/ui_check_parallel.mjs` | Runs the browser check (ui_check.mjs) as parts side by side, each in a browser of its own: about a third of the time |
| `scripts/us_energy.py` | Loads the weekly history of US oil and gas that ships with the app: python scripts/us_energy.py ([[D-144 Options desk, rates and the world\|D-144]]) The source is the bulk download of the US Energy Information Administration (about 60 MB, made for programs; public domain) |
| `scripts/us_prices.py` | Loads the history of the US figures that ship with the app: python scripts/us_prices.py ([[D-144 Options desk, rates and the world\|D-144]]) The US Bureau of Labor Statistics answers 25 questions a day per connection, too few for a table of all parts of inflation |
| `scripts/world_map.mjs` | Makes frontend/src/news/world.json from world-atlas country shapes: simplified, date-line shapes kept whole ([[D-140 A globe, depth and quiet skies\|D-140]]) |

### Other

| File | Purpose |
|---|---|
| `.env.example` | Which keys the app needs; the real ones go into .env, which is never committed |
| `CLAUDE.md` | Rules for future work sessions |
| `DECISIONS.md` | Index of all decisions |
| `README.md` | What the project is and how to start it |
| `config/home_hours.toml` | When the exchanges behind contracts on stocks, metals, energy and currencies are open: hours, holidays, early closes ([[D-145 Every market, and the exchange behind it\|D-145]]); renewed with scripts/home_hours.py |
| `config/ranking_universe.json` | Which perpetuals were among the largest in each month since 2020, delisted ones included ([[D-135 Ranking backtest over the largest coins\|D-135]]); made by scripts/ranking_universe.py |
| `config/splits.toml` | Share splits of contracts, with their sources; older prices are converted with it ([[D-146 Splits and payments count everywhere\|D-146]]); searched with scripts/find_splits.py |
| `docs/CUSTOMIZATION.md` | The plan for changing everything in the app, in stages ([[D-168 Every chart setting is declared once and opens in its own box\|D-168]]) |
| `docs/DATA-CONNECTIONS.md` | The plan for the build without data, where users connect their own ([[D-195 The shipped build has no data\|D-195]]) |
| `docs/DATA-RIGHTS.md` | What each data source's own terms allow: show, keep, pass on, and how to name it ([[D-167 Every data source has its rights written down\|D-167]]) |
| `docs/DESKTOP-2.md` | Checklist of the owner's second description of the desktop and the Academy paths ([[D-193 The terminal is an empty desktop with windows\|D-193]]) |
| `docs/PHASE-5-PLAN.md` | What is left of the last phase (usability and trimming), and the two choices only the owner can make |
| `docs/RECORDER.md` | How to run the always-on recorder, what it keeps, and where else it could run ([[D-169 The recorder runs on the user's own machine and writes down its gaps\|D-169]]) |
| `docs/WORKSPACE.md` | Plan for the window workspace: empty start screen, floating and snapping windows, deep settings |
| `recorder/Dockerfile` | The recorder as a container ([[D-169 The recorder runs on the user's own machine and writes down its gaps\|D-169]]) |
| `recorder/compose.yaml` | Runs the recorder's container and starts it again after a crash ([[D-169 The recorder runs on the user's own machine and writes down its gaps\|D-169]]) |
| `recorder/start-recorder.cmd` | Starts the recorder on Windows and again if it stops ([[D-169 The recorder runs on the user's own machine and writes down its gaps\|D-169]]) |
| `requirements-databento.txt` | Optional package for CME data |
| `requirements.txt` | Exact versions of the Python packages |
| `strategies/example-rsi-pullback.json` | Example strategy of the builder; it only tests the engine |
| `strategies/example-squeeze-breakout.json` | Example strategy of the builder; it only tests the engine |
