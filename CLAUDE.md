# Conventions for future sessions

Trading research platform (crypto perpetuals on the website; CME futures remain in the server code) for a student learning order flow and systematic trading. The Python engine runs in the visitor's browser (Pyodide, D-092). Correctness and verifiability come before feature count.

## Non-negotiable rules

1. **Document every change and every important finding, in short notes, each with a plain-English version.** After each batch of edits, run `scripts/notelog.py` (below); it reads the clock and records hashes and diffs. Never write a timestamp by hand. Put each discovery in `Notes/Findings/F-NNN <title>.md` and list it in `Findings.md`. Each decision gets `Notes/Decisions/D-NNN <title>.md` plus a row in `DECISIONS.md`. Add a note per work session to `Notes/Work Sessions/`. Owner-only items go in `Notes/Needs Owner.md`. Keep every note short and linked from `Notes/Index.md` (D-027). Every note starts with an `> **In plain words:**` line, `Notes/Plain English/` has a jargon-free page per topic and per session, and `notelog.py` requires `--plain` (D-038). After adding, renaming or removing a file, run `scripts/file_list.py`: it completes `Notes/Reference/File Catalog.md` from each file's first comment, and `run.py test` fails if a file is missing (D-129).
2. **Work in phases and stop after each one** to report what works, what doesn't and which decisions were made. Current status: `Notes/Index.md`.
3. **Freshness:** data over 60 minutes behind the market must show a warning. Never present stale data as current.
4. **No look-ahead:** signals on a bar's close execute at the next bar's open.
5. **UTC storage.** Convert only for display. CME sessions use US/Central.
6. **Reproducible:** pin exact versions. Same data and parameters give identical results.
7. **Every non-obvious choice goes in `DECISIONS.md`** with the next D-number.
8. **Never claim something works unless it was run.** Say what was verified and what wasn't.
9. **No trading advice** or claims of profitability. Example strategies only test the engine.

## Commands

```bash
python run.py test               # all unit tests, no network
node scripts/pyodide_tests.mjs   # the same Python tests inside Pyodide, as the website runs them (D-092)
python run.py --no-browser       # start the app
```

The owner may have the app running from the shared environment. Never stop it. For your own checks, use a separate home so a rebuild can't collide with it:

```bash
export TRADING_HOME="<scratch folder>/home"   # separate venv and cache
python run.py test
```

Other scripts need the project's virtual environment:

```bash
PY="$LOCALAPPDATA/TradingSoftware/venv/Scripts/python.exe"
export PYTHONPYCACHEPREFIX="$LOCALAPPDATA/TradingSoftware/pycache"
"$PY" scripts/smoke_live.py
"$PY" scripts/verify_against_provider.py http://127.0.0.1:8000
"$PY" scripts/system_check.py http://127.0.0.1:8000   # end-to-end: every feature, cross-tab agreement
"$PY" scripts/roll_dates.py      # regenerates Notes/Reference/Roll Dates.md
```

Log a change (stdin is the free-text body):

```bash
"$PY" scripts/notelog.py --title "Short title" --area data \
  --why "Reason" --verified "Exactly what was run and its result" \
  --plain "The change in everyday words" <<'EOF'
Details.
EOF
```

## Git

- The git database is outside OneDrive (`%LOCALAPPDATA%\TradingSoftware\git`); the folder holds a `.git` pointer file (D-029).
- One branch per phase, offered as a pull request on github.com/antrsamuel-spec/Trading-Software. Never commit straight to `main`.
- End commit messages with the Co-Authored-By line the harness specifies.

## Frontend

- Source in `frontend/` (React 19, TypeScript 5.9 strict, Vite 8). `run.py` builds it in `%LOCALAPPDATA%\TradingSoftware\frontend-build` and serves `web-dist` (D-028).
- Keep element IDs stable: `scripts/ui_check.mjs` drives the page by ID. Inside a chart window, build ids with `usePid()` (`frontend/src/ids.ts`): the first chart window keeps the plain id, the others get `t2-` ... `t12-` by window number (D-097, D-188). Every new browser storage key goes in `STORAGE_KEYS` (`legal/access.ts`) and on the storage page (07).
- Colours and fonts come only from `frontend/src/theme.ts` and CSS variables (D-084, D-087). Never hard-code a colour. Colours change at runtime: canvas code must read `palette` when it draws, and charts must re-apply options when `useThemeVersion()` changes.
- React selects only notice events that bubble; the check script uses the native value setter.

## Structure

- `src/tradinglab/data/adapters/`: one file per provider, implementing `BarAdapter`
- `src/tradinglab/data/cache.py`: Parquet cache; the only code that decides when to call a provider
- `src/tradinglab/data/service.py`: entry point for getting bars
- `src/tradinglab/data/continuous.py`, `rolls.py`: back-adjustment and roll calendar
- `src/tradinglab/sessions.py`, `freshness.py`: session and staleness rules
- `src/tradinglab/api/app.py`: FastAPI routes
- `src/tradinglab/backtest/`: engine, strategies, risk layer (`risk.py`), metrics, look-ahead check, evaluation
- `src/tradinglab/orderflow/features.py`: order-flow columns for backtests; strategies that use them set `needs_orderflow = True`, and `lookahead.mirror_after` must mirror any new column
- `src/tradinglab/builder/`: strategy builder. Every new indicator must be causal (tests/test_builder.py checks all of them automatically); regenerate Notes/Reference/Indicator Catalogue.md after catalogue changes
- `src/tradinglab/altdata/`: positioning data. Every value needs a correct `known_at`; Binance metrics count as known 5 minutes after their measurement, and the files of 2026-10-01 to 2026-11-15 are stamped early (F-050, F-091). Alignment: strictly before the bar close (D-080)
- `src/tradinglab/research/signal.py`: signal lab (D-081)
- `portfolios/`: saved portfolios (JSON); `backtest/portfolio.py` holds the combination maths (D-071)
- `strategies/`: saved builder strategies (JSON); tests use TRADING_STRATEGIES_DIR
- `src/tradinglab/backtest/robustness.py`: robustness tests; every random draw must take the request's seed
- `src/tradinglab/options/`: gamma estimates (Deribit); every output must stay labelled ESTIMATE
- `src/tradinglab/legal.py`, `config/legal.toml`, `frontend/src/legal/`: legal texts and public access (D-091). In server mode every new data source must call `require_data(<source>)` where it is used, and its licence must be checked (Notes/Legal LG-18 to LG-21) before visitors may see it. Never add cookies, analytics, external fonts or third-party scripts without updating the privacy policy (LG-14). After editing a legal text run `node scripts/legal_texts.ts`; after changing dependencies run `python scripts/licenses.py`; `run.py test` checks both. Theme names and the logo must not use other companies' names or marks (F-062)
- `frontend/src/terminal/`: the desktop (one for charts and market pages, D-188) and the command line (D-123). A new function goes in `functions.ts` (with its lesson) and its screen in `TerminalTab.tsx`; `terminal.test.ts` checks the list. Nothing is shown twice (D-124): extend an existing function or label before adding a similar one. Panels use the id prefix `t1-` to `t12-`. Panels and charts are placed by `chart/tiles.ts` and `components/Tiles.tsx` (D-130): rectangles that always fill the area, never remounted when moved; chart 1 always exists
- `frontend/src/options/`, `economy/`, `world/` (D-144): the calculations behind the option, economy and world pages. `options/exposure.ts` and `src/tradinglab/options/gamma.py` must give the same numbers (`gammaGolden.json`). `economy/us_figures.json` and `us_energy.json` are made by `scripts/us_prices.py` and `scripts/us_energy.py`; run them now and then. `frontend/api/` holds the website's server functions; the local server needs the same address in Python. Numbers quoted in lessons come from `scripts/lesson_numbers.py`
- `frontend/src/academy/`: the Academy (D-090). Lessons are `lessons/*.lesson` (format at the top of `parse.ts`). After editing a lesson, a demo or a figure, run `node scripts/academy_notes.ts`; `run.py test` fails if `Notes/Academy/` is out of date. Tour targets are element ids: renaming an id breaks a tour (the frontend tests check them). Lessons must describe the app as it is: update the matching lesson when a tool changes. Quant track (D-110): formulas use `\( \)` and `$$` (KaTeX); `:::exercise` blocks run in the browser's separate Python lab, and `tests/test_academy_exercises.py` requires every solution to pass, every starter to fail and every assert to carry a hint
- `frontend/`: React + TypeScript interface
- `src/tradinglab/browser.py`, `frontend/src/engine/`: the engine in the browser (D-092). Code must work without threads: guard thread or process use with `IN_BROWSER` (`browser.py`) and give background work a `step()`. Every Parquet read goes through `fileio.read_parquet_*` (F-064). New Python dependencies must exist as Pyodide 314.0.2 wheels (add them to `ENGINE_PACKAGES` in `frontend/scripts/fetch_pyodide.mjs` and to `BROWSER_PYTHON` in `scripts/licenses.py`). Any new host the engine contacts must be added to the CSP `connect-src` (`legal.py` and `frontend/vercel.json`) and to the privacy policy, and nothing may be contacted before the first-visit notice is confirmed (D-094). Run `node scripts/pyodide_tests.mjs` after Python changes
- `config/contracts.toml`: all contract specs; never hardcode them in Python

## Coding rules

- Bars follow `data/schema.py`: UTC index named `ts` holding bar OPEN time.
- Inject clocks and provider clients so that tests never touch the network or the real cache.
- Raise a `DataError` subclass whose message tells the user how to fix the problem.
- Keep generated or heavy files out of the OneDrive vault (D-004).
- Justify each new dependency in `requirements.in`, then regenerate `requirements.txt`.
- Phase 2 note: $12.50 is ES's value per **tick**. Its value per point is $50 (D-014).
- Provisional bars (`include_provisional=True`) are for display only. Never feed them to a backtest (D-021).
- Rendering bugs can be silent. After UI changes, run `scripts/ui_check.mjs`, which samples canvas pixels, and look at the screenshots (F-008).
