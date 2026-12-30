# OBRIUM

Charting, backtesting and order-flow footprints for every Binance USD-M perpetual (coins, and the contracts on stocks, funds, metals, energy and currencies): a Python research engine that runs **inside the browser** (Pyodide, D-092) and a React + TypeScript web interface. The website needs no server of its own; `python run.py` builds and serves the same site locally.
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
| `node scripts/pyodide_tests.mjs` | The same Python tests inside Pyodide, the browser's Python |

The build downloads the Python runtime for the browser (Pyodide 314.0.2, checked against its published hashes) once into the build folder. The first visit to the site downloads about 33 MB; later visits start from the browser's cache.

## The tabs

- **Picking a market:** the ticker search in the top bar and in each window: type letters, a name ("dogecoin", "micron") or a theme ("ai", "chips"); it suggests matching and related markets (D-095, D-145).
- **The desktop:** the Terminal opens as an empty desktop with your own background: nothing on it until you ask. The top bar holds the function bar (every page with the code to type, or click one), a market box and the list of your desktops; "Main" always exists and starts empty, and changes to any other desktop are kept by themselves. Up to six windows: move them by the top strip or with Ctrl, resize from any side, drop them onto set places. Each window's settings are behind the small gear in its bottom left corner; `DRAW` opens the drawing tools (D-193).
- **Chart:** candles, volume, freshness badge, data check. Coins trade around the clock; for a contract on a stock, metal or currency the hours in which its own exchange is closed are shaded, and prices before a share split are converted (D-145, D-146).
- **Backtest:** run an example strategy with your costs (dollars per contract for CME, a percentage for perpetuals). Funding payments and dividends are counted (D-146). Shows metrics, equity and drawdown charts, the trade list with CSV download, and a re-run that proves the result repeats.
- **Optimize:** a parameter sweep with in-sample beside out-of-sample, or walk-forward, always under an overfitting warning.
- **Legal (scales icon in the left bar):** imprint, terms, risk and no-advice statement, hypothetical-performance notice, privacy policy, browser storage, data sources and licences, open-source licences, trademarks, accessibility. Your details go in `config/legal.toml`. Each visitor's browser loads market data directly from Binance and Deribit for their own use, only after they confirm the first-visit notice (D-094).
- **Academy:** a built-in course. Pick a path at the top (day trader, scalper, prop firm, swing, options, systematic, long view) to get only the lessons that matter for it, in order, with the basics offered or skipped (D-194); or see everything. Lessons show their ideas on the live chart and walk through each window; every lesson is also a full note in `Notes/Academy`. Typing a window's code and `academy` (for example `FPC academy`) opens its lesson.
- **Start page:** after signing in you choose Terminal or Academy; the house icon leads back. Accounts use Supabase: copy `.env.example` to `.env` and fill in the project's address and publishable key. Without them the app opens without an account.
- **Appearance (gear in the left bar):** the desktop's background (presets, your own picture or video, text and colour), five layouts, colour themes including a light one, a colour picker for every colour and the size of the interface; remembered in your browser. The left bar holds only Home, Appearance and Legal.
- **Timeframes:** 1m, 5m, 15m, 30m, 1h, 2h, 4h, 1D (longer ones built from shorter bars; daily = one trading day).
- **Chart -> Footprint:** the candle chart with the trades inside each candle: sold x bought per price row, delta and point of control, live and in every timeframe (D-131). It loads the last hours at once and up to 24 hours as you scroll back; older candles stay plain. Built from Binance's merged live trades, so a few trades can land in the neighbouring candle.
- **Windows and indicators:** each window has its own market, timeframe and settings; drag the line between two windows to resize them. Indicators (volume profile, order book profile, SMA, EMA, Bollinger bands, VWAP on the price; volume, RSI, MACD, ATR, stochastic, delta in their own panes) with resizable panes. Remembered in the browser (D-097, D-130).
- **Chart -> Indicators -> Orderbook profile:** the waiting orders behind the candles, brighter where more were waiting, and the current book at the right edge (D-096). Sampled every 10 s while a chart shows it, kept 7 days in the browser. For reading the chart only; backtests do not use it.
- **Chart -> Heatmap:** draws Binance's order book as it changes: time to the right, price upwards, brighter where more orders wait, with trades as circles and the current book on the right; zoom, pan and contrast. Records from the moment it is opened, kept in memory for the visit only (D-098).
- **Chart -> Orderbook:** the waiting orders price by price, the trade list and seconds candles (view only). In every candle chart the newest candle moves with every trade.
- **Calendar:** big dates with a countdown, exchange holidays, new and closing contracts, live prices and the markets they tend to move.
- **Chart -> Gamma levels (estimate):** options gamma levels for BTC and ETH from Deribit's free data: zero gamma, call wall, put wall and a by-strike plot. Every number is an ESTIMATE based on an assumption about who holds the options.
- **Function bar:** markets, sectors and their strength, nights and weekends of stocks, coins, options (strikes, flow, hedging estimates), rates, inflation, currencies, energy, a world map with ships, notes, files and every tool (News, Research, Builder, Backtest, Optimize, Robustness, Portfolio). Type `HELP`. Ready-made desktops are in the desktop list (D-123, D-144, D-193).
- **Order-flow strategies:** three example strategies that read buying and selling pressure per bar (stacked imbalance, delta divergence, delta momentum). Picking one switches to whole past days (1 to 14) from Binance's exact trade files.
- **Research (signal lab):** test whether any indicator predicts returns before building a strategy: buckets, information coefficient by horizon, unseen-data check, trading costs, stability over time, a multiple-testing bar and a plain verdict. "Use in a strategy" turns a signal into a Builder draft.
- **Positioning data:** funding, open interest, long/short ratios, taker ratio (Binance, every coin) and DVOL implied volatility (Deribit, BTC and ETH), free with years of history, as indicators in the Builder and the lab. Check them with `python scripts/verify_alt_data.py`.
- **Portfolio:** combine up to 10 strategy legs (any strategy, any market) with equal, custom or inverse-volatility weights: combined equity, correlation matrix, drawdown reduction from diversification, and portfolio robustness. "Add to portfolio" in Backtest adds the tested setup. Saved in the browser (or `portfolios/` with the local server).
- **Builder:** make your own strategies without code: 162 indicator choices in searchable boxes, 8 stages (filters, long/short entry, exits, stops/targets/trailing, sizing, limits, save), unlimited rules. Saved in the browser (or `strategies/` with the local server); "Save and backtest" / "Save and optimize" hand them over; every backtest runs an automatic look-ahead check.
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

The website uses Binance (and Deribit for BTC/ETH options). Yahoo and Databento remain in the local server code and its tests only.

| Menu name | Back-adjusted | Setup |
|---|---|---|
| Yahoo continuous (default) | No; known roll jumps are marked | None |
| Yahoo contracts | Yes | None; only contracts Yahoo still lists |
| Databento | Yes | `DATABENTO_API_KEY`; paid, $1 cap per request; not yet tested live |
| Binance perpetual (every USD-M coin) | Not needed (never expires) | None; free public data, trades included. The only source on the website (D-093) |

Details: [[Data Sources]].

## Where things are

| Path | Contents |
|---|---|
| `src/tradinglab/` | Python: data layer, backtest engine, API |
| `frontend/` | React + TypeScript source; `frontend/src/engine/` runs the Python engine in a Web Worker |
| `config/` | Contracts, execution costs, holidays, observed rolls |
| `tests/` | Python tests (`frontend/src/*.test.ts` for TypeScript) |
| `scripts/` | Live checks, CLI backtest, documentation tools |
| [[DECISIONS]] | Index of every non-obvious choice |
| `Notes/` | Changelog, findings, decisions, references, plain-English explanations |
| `Notes/Legal/` | The legal review: one note per topic, the texts visitors see, the owner checklist |
| `Notes/Academy/` | The Academy's lessons as notes (generated from `frontend/src/academy/lessons/`) |

Python environment, npm packages, built web interface, price cache and git database all live in `%LOCALAPPDATA%\TradingSoftware`, outside OneDrive. Set `TRADING_HOME` to move them.

## GitHub

Public repository: https://github.com/antrsamuel-spec/Trading-Software. Each phase arrives as a pull request for review.
