---
tags: [phase]
phase: 58
---

# Phase 58 - Options Desk and World

Up: [[Index]] · Decision: [[D-144 Options desk, rates and the world|D-144]] · Session: [[2026-12-25 S61 Options desk, rates and the world]] · Plain English: [[PE-75 Options, rates and ships]] · Legal: [[LG-46 Options desk and world page - legal check|LG-46]] · Builds on: [[Phase 57 - Volume Profile]]

> **In plain words:** eleven new pages in the terminal: what open options do to the price, where interest rates may go, how much oil is in storage, and what the earth looks like today, with ships, storms and straits. Each page has a lesson.

Branch `phase-58-options-desk`.

## What was added

**Options** (Bitcoin, Ether and the other coins on Deribit)

| Type | Shows |
|---|---|
| `GEX` | The strength of every strike, and a line of tiles: state, flip, walls, lean, hedging, next expiry |
| `GXM` | All expiries side by side, as a surface, or several coins side by side |
| `GXF` | The strikes over time behind the price: replay, earlier days, a landscape |
| `GRK` | What would have to be hedged if the price were somewhere else at a later hour |
| `FLOW` | Who buys options: pressure, premium, hedging, the largest trades |
| `RGM` | The state in detail: now and before, open and traded, expiries, a checklist, the record |

**On the price chart:** the indicators **Expected range** and **Time quarters**.

**Economy and world**

| Type | Shows |
|---|---|
| `GC` (extended) | Every day of the curve in 3D, yields after inflation, gaps, moves over a day to a year |
| `WIRP` | Where the Fed's rate may go, estimated from Treasury bills |
| `ECST` (extended) | Growth, private spending, how unusual a figure is, what inflation is made of |
| `FX` (extended) | Three months, range, a ranking of strength |
| `ENRG` | US oil and gas against what is usual for the season |
| `GLOB` | The earth: satellite picture of the last full day, day and night, straits, storms, earthquakes, headlines, ships |
| `SHIP` | Straits against last week and last year, 18 ports from space, ships now in the Baltic Sea |
| `DATA` | 18 sets of data as files, put together in the browser |

**Around it:** six authorities among the news sources, five world clocks, six ready-made desks under **View**, satellite picture and night for the News globe. The dates on the charts now stand at midnight of the chosen time zone ([[F-102 Days on the charts began at midnight world time|F-102]]). When a source fails, its page asks again after a minute ([[F-103 A page waited up to an hour after a source failed|F-103]]). Large charts take the height their panel has. Long calculations run in small pieces, so that live prices keep moving ([[F-104 Pages with options stood still for moments|F-104]]).

**Academy:** the elective tracks [[AC E1.1 Gamma, strike by strike|Reading the options market]] and [[AC E2.1 Reading a US figure - new, usual, unusual|Reading the world economy]], lessons on time quarters and on files: 18 lessons, 15 practice tasks, 12 drawings, two final tests.

## Where the code is
- `frontend/src/options/`: `exposure.ts` (what a strike means), `flow.ts` (trades), `record.ts` (the record), `field.ts` (over time).
- `frontend/src/economy/`: `curves.ts`, `prices.ts`, `energy.ts`, the shipped figures `us_figures.json` and `us_energy.json`.
- `frontend/src/world/`: places, straits, ships, satellite pictures.
- `frontend/src/chart/relief.ts` and `components/SurfaceChart.tsx`: the 3D surface. `components/WorldGlobe.tsx`, `WorldMap.tsx`.
- `frontend/api/energy.js`: the website's first server function. It fetches the energy agency's files and gets no data about the visitor.
- `scripts/us_prices.py`, `us_energy.py`, `sea_lanes.py`, `lesson_numbers.py`.

## Verification
- Python: 889 tests passed; in the browser engine 887 passed and 2 were skipped, as always there. Interface: 456 tests in 42 files passed, type check clean. Academy notes, legal texts, licence list and file catalog are up to date.
- **Full `ui_check.mjs`:** 619 passed, 0 failed (25 December 2026, commit `736907e`). The pages `ECON` and `COUN` could not be checked, because the statistics of the BIS were out of service that day; both say so.
- Gamma numbers of the browser and of the Python engine are equal (`gammaGolden.json`).
- All 52 guided stops of the new and changed lessons open their page and point at the right part.

## Limits
- Who holds an option is not public. Everything about hedging is an estimate, and every page says so.
- Only the options on Deribit are counted, about half of all Bitcoin options ([[F-105 Deribit has only about half of the Bitcoin options|F-105]]).
- On the website the record of options grows only while the app is open.
- The live map of ships covers the Baltic Sea only. Counts in straits are some days old.
- The figures that ship with the app get older. New months and weeks are loaded in the browser, but `scripts/us_prices.py` and `scripts/us_energy.py` should be run now and then ([[Needs Owner]]).
- Nobody has tested here whether any of these pages helps to predict a price.
