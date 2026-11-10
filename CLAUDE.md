# Conventions for future sessions

Futures research platform for a student learning order flow and systematic trading. Correctness and verifiability come before feature count.

## Non-negotiable rules

1. **Document every change and every important finding, in short notes.** After each batch of edits, run `scripts/notelog.py` (below); it reads the clock and records hashes and diffs. Never write a timestamp by hand. Put each discovery in `Notes/Findings/F-NNN <title>.md` and list it in `Findings.md`. Each decision gets `Notes/Decisions/D-NNN <title>.md` plus a row in `DECISIONS.md`. Add a note per work session to `Notes/Work Sessions/`. Owner-only items go in `Notes/Needs Owner.md`. Keep every note short and linked from `Notes/Index.md` (D-027).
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
"$PY" scripts/roll_dates.py      # regenerates Notes/Reference/Roll Dates.md
```

Log a change (stdin is the free-text body):

```bash
"$PY" scripts/notelog.py --title "Short title" --area data \
  --why "Reason" --verified "Exactly what was run and its result" <<'EOF'
Details.
EOF
```

## Structure

- `src/tradinglab/data/adapters/`: one file per provider, implementing `BarAdapter`
- `src/tradinglab/data/cache.py`: Parquet cache; the only code that decides when to call a provider
- `src/tradinglab/data/service.py`: entry point for getting bars
- `src/tradinglab/data/continuous.py`, `rolls.py`: back-adjustment and roll calendar
- `src/tradinglab/sessions.py`, `freshness.py`: session and staleness rules
- `src/tradinglab/api/app.py`: FastAPI routes
- `web/`: static page, no build step (D-002)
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
