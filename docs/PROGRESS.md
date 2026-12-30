# Progress of the OBRIUM programme

> **In plain words:** where the work stands, so that a new session can carry on.

- Brief: `docs/OBRIUM-BRIEF.md` (the owner's text; not in git, the repository is public).
- Approved on 28 December 2026: Phase 0 and Phase 1 on local branches. On the owner's yes, both were pushed, merged into `main` and deployed (`10da0bf`), and the live site was checked.
- Branches, stacked (now in `main`): `obrium-0-audit` → `phase-0-obrium` → `phase-1-trust`.
- Rules: ask before deleting a feature, adding a large dependency or changing stored data formats; one commit per item with its number.

## Workspace (the owner's DeepCharts-style wish, `docs/WORKSPACE.md`)

- W1 empty start screens (D-177), W2 floating windows (D-178), trade-list window (D-180), footprint shapes (D-179), settings templates (D-181): all live.

## Done (live)

| Item | What | Checked by |
|---|---|---|
| 0 | Rename to OBRIUM; imprint from private variables | `test_brand.py` |
| 20, part | Volume profile indicator; profiles on the side the user chooses (D-161) | `volumeProfileView.test.ts` |
| 30 | `scripts/number_check.mjs`; local error log (D-162) | 11 of 11 BTC figures agree; a wrong price fails it |
| 1 | Options priced against the Deribit index (D-163) | `referencePrice.test.ts`, `test_gamma.py` |
| 2 | One data health indicator (D-164) | `health.test.ts`; network cut in Chrome |
| 3 | Holes in trade data hatched; lines break (D-165) | `flowLine.test.ts`; `verify_footprint.py`, 12 of 12 candles exact |
| 11 | Dated BIS copy and Try again (D-166) | `stored.test.ts`, `test_bis_snapshot.py`; Chrome with the BIS down |
| 12 | `DATA-RIGHTS.md` (D-167) | quotes from the providers' pages; unread pages marked |

Full browser check, 28 December: 726 passed, 1 failed (it expected the old logo); that check passes after the fix.

## Done (live): data recorder, settings boxes, frame layout, chart tabs

On the owner's yes, merged into `main` (`b326bfa`), pushed and deployed; the live site serves the new build and its sign-in page loads. Nothing behind the sign-in was checked on the live site.

| Item | What | Checked by |
|---|---|---|
| 6 | Data recorder (D-169), `phase-2-recorder` | `test_recorder.py`, `test_read_only.py`; full browser check 730 of 730; 72-hour run not done |
| C1 | Chart look boxes (D-168) | `look.test.ts`; in the same full check |
| C2 | Indicator boxes (D-170), `custom-2-indicator-boxes` | `indicatorSettings.test.ts`; Chrome |
| C3 | Footprint and heatmap boxes, Frame layout, size slider (D-171, D-172), `custom-3-footprint-heatmap-frame` | `footprintSettings.test.ts`; Chrome |
| C4 | Chart tabs and movable rail (D-173), `custom-4-tabs` | `workspaceTabs.test.ts`; Chrome at four widths |

Full browser check of C1 to C3: 731 passed, 3 failed (an old layout count, fixed; the news feed counted as stopped after 3 quiet minutes, open; a count of order book pixels that depends on the market).

## Phase 2 now (29 December, all live)

- Item 4, heatmap history (D-185): the heatmap reads a recorder on this computer.
- Item 6, recorder: built; the 72-hour run is the owner's to do.
- Item 7, condition alerts (D-174 to D-176, D-182, D-186): 13 kinds, each replayed in `alertsReplay.test.ts` with made-up messages in the exchange's format (its data may not be committed). Alerts are checked only while the page is open.
- Item 5, Telegram: not started; needs a bot the owner creates.
- Item 8, Bybit: not started. Its terms could not be read (the pages time out for the automated reader); the owner has to paste or check them.

## Phase 3 (started 29 December)

- Item 9, part: a Liquidations pane under the chart (shorts minus longs per candle, smallest size filter, totals since watching began). Not built: markers on the price chart and recorded history for liquidations.
- Item 23, timeframes: built (1w, 1M, typed minutes and hours under a day, a box to type into and the , key). Not built: typed lengths of several days (3d).
- Item 24, longer history: built (older candles load as the chart is zoomed or scrolled left, back to the first one; downloaded data has a limit and a clear button on the SAVE screen).
- Item 25, order flow: built (smallest size per market, large-trade circles, one order added up, speed of tape, delta divergence, spot against perpetual delta; stacked imbalance and heavy absorption existed already). Circles count only while the page is open.
- Item 20, volume profile: built (on screen, last candles, day, week, several days together, fixed range as a drawing; POC, value area, HVN, low volume nodes, bought and sold, developing POC; says when estimated).
- Item 22, level touch alert: built (condition alert "Price touches a key level"). Item 9, markers: liquidations from a chosen size are marked on the price chart; recorded history for liquidations is not built.
- Item 10, position size and risk calculator (D-187): built (`BTC RISK SIZE`); liquidation is an estimate from a typed maintenance rate.
- Item 21: built. VWAP by day, week, month with bands (indicator); "Anchored VWAP" drawing tools, with and without bands.

## Phase 4 (started 29 December)

- Item 15: buy and hold over the same window, capital and costs, funding included, as a line and in figures.
- Item 16: expectancy, average R, Sortino, Calmar, losing streak, time under water, MAE and MFE, splits by hour, weekday, month, side and regime.
- Item 18, part: before costs, costs and net side by side with a warning; maker and taker fee presets (from the example on Binance's help page; the live fee table could not be read). Not built: slippage that grows with size or follows a recorded spread.
- Item 17: the two drawdowns are explained and labelled (candle by candle against trade by trade; `tests/test_drawdowns.py`).

Owner's rule since 29 December: finished, tested work is committed, merged and pushed without asking. The yes for Phase 5 came on 30 December.

- Item 14, trades on the chart: click a row in the trade table. Checked in the browser at 1440x900 (entry line, markers); stop and target lines by unit test.

- Item 26, journal (the existing JRNL screen, extended): CSV import with column matching, fills merged into trades, fees, funding, planned against final stop, mistake and feeling tags, money results. Not built: read-only key import (a browser cannot keep such a key safely, and the CSV route needs none) and screenshots (they would not be in the save file yet).
- Item 27, prop firm guard (in JRNL): own limits, room left, warnings. Counts closed trades in the journal only. Checked in the browser at 1440x900.

- Item 28, calendar: previous and actual side by side for US releases, countdown as before. **No forecast and so no surprise figure**: no free source was found whose terms allow it (FinanceCalendar's free tier leaves the numbers out; they start at US$4.99 a month, so not used). Checked in the browser at 1440x900.

- Item 19, chart replay: pick a day, step or play; later candles, live data, gamma levels and feed indicators are hidden; practice trades are not saved. Not on footprint charts. Checked in the browser at 1440x900.

- Item 13, forward testing (in the Backtest tab): a frozen rule, only later trades, a hash-chained log, comparison with the backtest and warnings. **Differs from the brief:** checks run in the app when asked, not by the recorder (it does not carry the engine); slippage is simulated on both sides, so it is not compared. Checked in the browser at 1440x900 (start and check; no new trade had happened yet, the counting is covered by unit tests).

- Item 29, sync and backup (in SAVE): encrypted in the browser, kept on the own recorder (new /sync endpoint, last 10 revisions), refuses to overwrite a newer copy, restore test, reminder after two weeks without a copy. Checked in the browser at 1440x900 against a recorder on a test port. The owner's recorder has to be restarted to get the new endpoint.

- Full browser check, 29 December: run after Phase 4. Fixed: the Replay button stuck out of small charts. Four expectations were out of date (more indicators and tools, per-market trade size, number keys). After the fixes all parts pass, except that Binance refused a live-price connection twice (403, their server). Part 0 was not rerun; it had passed. New screens were looked at at 1440x900 only, not at 1024x700 or 375x812 (phone layout is Phase 5).

- Item 9, recorded history: with the owner's recorder set, the Liquidations pane and markers start from what it kept (up to 14 days); times it was off or cut off stay blank. Not built: the optional estimated liquidation-level map. Checked in the browser at 1440x900 against a test recorder with made-up orders and a gap.

## One desktop (29 December)

- Footprint columns, single prints and volume clusters.
- The Chart and Terminal tabs are one desktop (D-188). Saved chart layouts and tabs are taken over on first opening; the old data stays untouched.
- News, Research, Builder, Backtest, Optimize, Robustness and Portfolio open as windows on it (D-189).
- Windows linked by colour show the same market, charts included.
- Cumulative volume delta has a window of its own (`CVD`): perpetual and spot, per day or over everything loaded.
- Academy tours outline their control again on the desktop (they compared the old tab names).
- Chart windows show the market and chart-type menus again.
- A maximized window can be minimized and closed. With twelve windows open, a new page takes a page's place, not a chart's.
- Full browser check, 29 December: parts 3 and 4 on the final code, 227 passed, 1 failed (an option tour timed out while loading; it passes alone). Parts 1 and 2: 504 passed, 5 failed (Binance refused the live connection; a script step, fixed and re-run with the rest of its part, 65 passed). The plan for Phase 5 is in `docs/PHASE-5-PLAN.md`.

## Desktop, second version (30 December, D-193)
Checklist: `docs/DESKTOP-2.md`. All 20 items are built, checked and live.
- Empty desktop, one top bar, desktops and views in one list, windows with a Settings gear, `DRAW`, `X academy`.
- Grid lines stop at profiles, volume bars and footprint cells; no box behind footprint candles.
- Footprint profile: much wider, figures left or right, rounded or in full; typed numbers past every slider.
- Academy paths: pick a kind of trading, basics in or out, only the lessons that matter, in order (D-194).
- Checked 30 December: 786 frontend tests; the Python and engine tests; the whole browser check in five parts. Two kinds of failure came from outside the code: Binance asking for a pause after two full runs in a row, and a quiet market moment; both passed when run again.

## Data connections (30 December, D-195)
A second, empty build: no data source is asked for anything until its user connects it. Stages 1 and 2 are built (a provider layer with Binance as its first adapter, D-196, and dated crypto futures); stage 3 (Rithmic) waits for developer access. See `docs/DATA-CONNECTIONS.md`.

## Waiting for the owner

1. Imprint variables in Vercel.
2. A Telegram bot, for alerts with the page closed.
3. A 72-hour run of the recorder on their computer.

## Not done

- Item 5 (Telegram) and item 8 (Bybit; may not store or relay data until its terms are read).
- Phase 4 (started).
- Item 12: Deribit, Bybit, IMF, NASA EONET, Bluesky and the Copernicus legal notice were not readable.

## Phase 5: usability and trimming (30 December)
Approved by the owner; item by item in `docs/PHASE-5-PLAN.md`.

- Phone: two-row header, one window at a time with swipe, finger-sized controls.
- Nothing under 12 px, readable contrast in every theme (held by a test).
- Function bar list: favourites, main pages, then Advanced. Favourite markets in the search.
- Charts: compare a second market, a list of drawings. News: chosen market first, muted words.
- Keyboard resizing; bought and sold are never told apart by colour alone.
- Time zones: the computer's own by default.
- First visit: 28.3 MB (target 33 MB).
- Checked 30 December: 820 frontend tests; 1160 Python tests, 1143 in the browser engine; the whole browser check in five parts. Failures in the first run came from Binance asking for a pause, and one from the muted-words box standing before the news search (fixed). The price table needed 36.7 s in a full desktop (31.2 s on the version before), so its check now waits 60 s.
