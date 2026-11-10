# Futures Trading Research Platform

Python data layer, FastAPI backend and web chart for studying CME equity index futures.
Research and education only. Nothing here is trading advice.

**Status:** Phase 1 complete and improved. Start at [[Index]]; open items are in [[Needs Owner]].

## Run it

Requires Python 3.11. From this folder:

```
python run.py
```

The first run, and any run after the pinned packages change, builds a fresh environment, which takes a few minutes. Then it opens http://127.0.0.1:8000/. If it says the environment is in use, stop the running app (Ctrl+C in its terminal) and run it again.

| Command | What it does |
|---|---|
| `python run.py` | Set up if needed, start the server, open the browser |
| `python run.py --no-browser` | Same, without opening a browser |
| `python run.py --port 8010` | Use another port |
| `python run.py test` | Run the 156 unit tests (no network needed) |

## The freshness rule

All market data must be no more than **60 minutes old relative to the market**.

- **Staleness** = the latest moment the market was open, minus the end of the newest data.
- The badge always shows `data as of <timestamp>` and the staleness in minutes. Over 60, it turns red with a warning banner.
- When the market is closed (weekends, the daily halt, holidays in [[Holiday Calendar]]), data up to the close counts as current.
- On 15m and 1h charts, the bar still forming is built from completed 5m bars and drawn faded. That keeps the hourly chart well under the limit. These provisional bars are for display only.
- The page re-checks every 30 seconds, so a page left open goes stale visibly.

## Data sources

| Menu name | What it is | Back-adjusted | Setup |
|---|---|---|---|
| Yahoo continuous (default) | Yahoo's stitched front month, e.g. `ES=F` | No; known roll jumps are marked | None |
| Yahoo contracts | Live single contracts, stitched by this app | Yes | None |
| Databento | CME contracts, stitched by this app | Yes | API key; paid |

**Yahoo limits:** 1m bars go back 29 days, 5m and 15m 59 days, 1h 729 days. Cached data stays available after that. Yahoo deletes contracts after expiry, so "Yahoo contracts" only reaches back to the oldest listed contract.

**Databento:** set `DATABENTO_API_KEY` (`setx DATABENTO_API_KEY "your-key"`, then a new terminal), run `python run.py`, and choose it in the menu. It is never selected automatically. Every request is refused above $1.00 (`DATABENTO_MAX_COST_USD`). It has **not yet been run against the real API**: first run `python scripts/databento_check.py` (free), then with `--fetch` (cents).

## Below the chart

- **Data check:** the share of expected bars present and the longest gap. Missing bars are never filled in.
- **Cache:** how many days came from local files and how many provider calls were made.

## Where things are

| Path | Contents |
|---|---|
| `src/tradinglab/` | Application code |
| `web/` | Chart page |
| `config/` | Contracts, holiday hours, Yahoo's observed rolls |
| `tests/` | Unit tests |
| `scripts/` | Live checks and documentation tools |
| [[DECISIONS]] | Index of every non-obvious choice |
| `Notes/` | Changelog, findings, decisions, references |

The cache and environment are in `%LOCALAPPDATA%\TradingSoftware`, outside OneDrive. Set `TRADING_HOME` to move them.

## Extra checks (network or browser)

See [[File Catalog]] for every script. With the app running:

```
python scripts/verify_against_provider.py
node scripts/ui_check.mjs http://127.0.0.1:8000/ <output-folder>
```

These use the project's environment; see [[CLAUDE]] for the exact commands.
