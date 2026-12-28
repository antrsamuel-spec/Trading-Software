---
tags: [phase]
phase: 59
---

# Phase 59 - Every Market

Up: [[Index]] · Decisions: [[D-145 Every market, and the exchange behind it|D-145]], [[D-146 Splits and payments count everywhere|D-146]] · Session: [[2026-12-25 S62 Every market]] · Plain English: [[PE-76 Stocks, gold and oil around the clock]] · Legal: [[LG-47 Contracts on stocks and other markets - legal check|LG-47]] · Builds on: [[Phase 58 - Options Desk and World]]

> **In plain words:** the app now also has the 260 contracts on stocks, funds, metals, energy and currencies, in every tool. It knows when their real exchange is closed, converts share splits, and counts dividends and funding in every test. Six long lessons explain it.

Branch `phase-59-every-market`. First part of a programme of five phases (59 to 63).

## What was added

**Markets:** 224 stocks and funds of the USA, 32 of Korea, Hong Kong, Taiwan and China, 3 companies that are not on an exchange yet, 10 metals and energy contracts, 4 currency pairs. They work in every tab: chart, footprint, order book, Terminal, Research, Builder, Backtest, Optimize, Robustness, Portfolio.

| Type | Shows |
|---|---|
| `PERF` (new) | A list over 1, 7, 30, 90 and 365 days. The colour says how unusual that is for each market. Strength from 0 to 100. With `SECTORS`: whole industries. With `ROTATION`: who is gaining, as a picture |
| `NITE` (new) | While the exchange is closed: how far each contract has moved since its close, also in usual days |
| `GAPS` (new) | Every night and weekend of up to a year of one market, and what the session after it did |
| `DES` | Which exchange stands behind it, open or closed, countdown, change since the close, last dividend, last split, what a leveraged fund follows |
| `FUND` | Dividends in dollars per share, apart from funding |
| `MOST`, `MAP`, `SECT`, `EQS`, `W`, `CORR`, `COMP` | Classes and sectors: `MAP STOCKS`, `EQS CHIPS`, `CORR STOCKS`, `W MACRO` |
| `ECO` and the calendar | Exchange holidays, early closes, monthly expiry of US options, new and closing contracts |
| `N` | News of a company by its name |
| View, **Stocks** | A ready-made desk of four pages |

**Charts:** closed hours are shaded; splits are converted.

**Builder, Backtest, Optimize, Robustness, Portfolio:** funding and dividends count ([[F-110 The ordinary backtest left funding out|F-110]]). Four new measures in the group "Home exchange": open or closed, minutes since the opening and until the close, levels of the last session, move since the close and opening gap.

**Academy:** new elective track with six long lessons ([[AC E4.1 A contract that never closes on a market that does|E4.1]] to [[AC E4.6 Funding, dividends and splits in a test|E4.6]]), five drawings, six practice tasks, six Python exercises. Ten older lessons were corrected where they said "coins only".

## Where the code is
- `config/home_hours.toml`, `src/tradinglab/home_hours.py`, `frontend/src/homeHours.ts`: hours and holidays.
- `config/splits.toml`, `src/tradinglab/splits.py`, `frontend/src/live/splits.ts`: splits.
- `src/tradinglab/backtest/payments.py`, `engine.py` (1.4.0): payments.
- `frontend/src/assets.ts`: names, classes, sectors. `terminal/strength.ts`, `nights.ts`, `lists.ts`: the calculations.
- `scripts/home_hours.py`, `find_splits.py`, `market_study.py`: renew the tables, repeat the study.

## Verification
- Python 981 passed, in the browser's engine 979 passed and 2 skipped, interface 484 passed in 44 files.
- **Full `ui_check.mjs`:** 642 checks passed, 5 failed on 25 December 2026. Four fell into a break of this computer's internet connection (name not resolved); the fifth looked in the second in which a new minute began, and the check now waits. All five passed when repeated on 27 December 2026. The statistics service of the BIS was down, so ECON and COUN could not be checked.
- The hours were compared with Binance's own schedule of two weeks: Korea, Taiwan, China, Hong Kong and currencies agree to the minute; the two differences (New Year's Day of metals, the first night of the US stocks in the list) are explained in the file.
- Findings: [[F-110 The ordinary backtest left funding out|F-110]], [[F-111 Prices before a share split were not converted|F-111]], [[F-112 What a year of stock contracts says about nights, strength and leverage|F-112]], [[F-114 A quiet market was called not live|F-114]].

## Limits
- Shanghai's calendar ends on 31 December 2026, the others at the end of 2027 ([[Needs Owner]]).
- The fee of these contracts is not confirmed; the app uses 0.05 % per side and says so.
- Contracts are young: the oldest stock contract began in January 2026. A test over one year of one market says little.
- What the price of a company that is not listed yet rests on was not checked.
