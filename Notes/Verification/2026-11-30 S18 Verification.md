---
tags: [verification]
date: 2026-11-30
---

# 2026-11-30 S18 Verification

Up: [[Index]] · Session: [[2026-11-30 S18 Heatmap and chart layouts]]

> **In plain words:** what was run to check the heatmap, the chart layouts and the live order-book heatmap, and what was not checked.

## Phase 13: liquidity heatmap

| What was run | Result |
|---|---|
| Binance sources probed by hand (`/fapi/v1/depth?limit=1000`, `bookDepth` archive for 2026-11-28) | 1,000 levels a side spanning about ±0.23 % for BTC; archive rows every 30 s at ±0.2/1/2/3/4/5 % ([[F-069 There is no free history of the full order book\|F-069]]) |
| `tests/test_heatmap.py` (12 tests: grouping, minute averages, retention, re-binning, band differences, checksum, unpublished days, endpoints, crypto-only) | 12 passed natively and inside Pyodide |
| `python run.py test` (scratch home) | 587 Python tests passed; TypeScript clean; 84 frontend tests passed (5 new in `heatmap.test.ts`); Academy, legal and licence notes up to date |
| `node scripts/pyodide_tests.mjs` (the whole Python suite inside Pyodide) | 586 passed, 1 skipped (the thread test that cannot run in a browser) |
| `scripts/ui_check.mjs` against the built site (port 8124, new browser profile) | **130 PASS, 0 FAIL**, no browser errors (10 new heatmap checks) |

Heatmap checks in the browser: live book sampled (best bid/ask shown, 2,000 levels); recorded minutes and 7-day retention reported; current-book profile pixels at the right edge (green and red only with the heatmap on); engine cells with every bid row at or below the ask rows; SOL book; archive bands load with the "published tomorrow" note; hovering a band shows "Heatmap: $38.0M resting asks 61824.0–62418.5 (average)"; switching off removes the status line; only the site, Binance and Deribit were contacted.

The first browser run failed one check (the hover scan missed the one-minute-wide recorded column); the check now hovers the archive bands, which cover days. The screenshots showed the first band colours too strong; fixed before the second run.

![[2026-11-30-s18-heatmap-book.png]]
![[2026-11-30-s18-heatmap-bands.png]]

**Not verified:** Firefox and Safari; phones; behaviour over a full day of recording (only minutes were recorded during the checks); markets where Binance publishes no depth archive (handled by code and a unit test, not seen live).

## Phase 14: chart layouts, indicators, resizing

| What was run | Result |
|---|---|
| `python run.py test` (scratch home) | 587 Python tests passed; TypeScript clean; **93** frontend tests passed (9 new in `layouts.test.ts`: layout tiling, divider limits, stored shares, workspace repair, indicator ids, VWAP day reset, stochastic, causality of every indicator, pane sizes); Academy (44 lessons), legal and licence notes up to date |
| Pyodide suite | Not re-run: Phase 14 changes no Python (the Phase 13 run above applies) |
| `scripts/ui_check.mjs`, third run (port 8124, new browser profile) | **150 PASS, 1 FAIL**, no browser errors. The one failure was "element ids are unique": the duplicates were the chart library's own logo link (`tv-attr-logo`) and an id inside its logo picture, added once per chart. The check now skips the library's logo; a separate browser probe of the two-by-two layout then found **no duplicate id of ours** |

Phase 14 browser checks: volume pane labelled by default; the menu lists all nine indicators; RSI, MACD and SMA added with values ("RSI 14 46.8", "MACD 12, 26, 9 -7.4 / -6.3 / -1.1", "SMA 20 58931.6"); RSI length 7 applied; MACD removed with its pane; dragging the divider above RSI grew it (pane top 439 → 382 px) and stored its size; two charts side by side, second on 1h, own indicators; divider between charts dragged (649/649 → 849/449 px); "Same market in all charts" moved the other chart to ETH 1h; two by two with data in all four; short toolbar with "More settings"; Enlarge and Back to layout; layout, sizes and RSI pane restored after a reload.

**Found and fixed during the checks:**
- First run: in the two-by-two layout each chart's toolbar wrapped onto four lines and the footer filled the rest, so the lower charts were barely visible (screenshot). Small charts now show market, timeframe and indicators; "More settings" shows the rest; footers are one line.
- First run: the new layout buttons used ids starting with `layout-`, which the Appearance page's check also counts (its layout templates); renamed to `chart-layout-*`.
- First run: the indicator checks read values before the chart's data had arrived, because the engine was still finishing the heatmap's archive downloads (one engine worker, requests one after another). The check now waits for the data. A visitor sees the same: right after turning off the depth bands while days are still loading, the next chart can take a little longer to load.

![[2026-11-30-s18-indicators.png]]
![[2026-11-30-s18-layout-four.png]]

**Not verified:** touch dragging on a phone or tablet (pointer events are used, but no touch device was tested); narrow screens below 720 px (charts stack by CSS, not checked in a browser); Firefox and Safari. Known cosmetic limit: in very short bottom panes the chart library's logo can cover the start of the pane label.

## Phase 15: live order-book heatmap

| What was run | Result |
|---|---|
| Binance's streams probed with a WebSocket client ([[F-070 Binance futures streams moved to separate paths\|F-070]]) | Depth on `/public` and `/market`-separated aggregated trades work; old path sends no aggregated trades; 58 of 58 depth events chained (`pu` = previous `u`) on both paths |
| `python run.py test` (scratch home) | 587 Python tests passed; TypeScript clean; **105** frontend tests passed (12 new in `liveHeatmap.test.ts`: book sync rules, recording, merging, feed with fake sockets, drawing helpers, settings); Academy and legal notes up to date |
| `node scripts/pyodide_tests.mjs` | 586 passed, 1 skipped (only change in Python: `binance_symbol` in the market list) |
| `scripts/ui_check.mjs` (port 8124, new browser profile) | **161 PASS, 0 FAIL**, no browser errors; hosts contacted: the site, `fapi.binance.com`, `fstream.binance.com` |

Live heatmap checks in the browser: connects and loads the book; heat columns drawn; bid/ask lines and "Book now" bars in buyer and seller colours; status names the recording; hover reads "$747.0K resting (12.76 BTC) on the asks" with the trades of that half second; contrast changes how much is lit; dragging leaves live mode and "Follow live" returns; a second chart of BTC shares the recording (same start time); switching back restores the candles.

**Found by the browser check and fixed before commit:** (1) when the downloaded order book was newer than every buffered update, the next update was wrongly treated as a gap, so the app re-downloaded the book in a loop until Binance answered 429 (too many requests). The first update after such a snapshot must now straddle it (Binance's rule), and downloads are at least 5 s apart (60 s after a 429); a unit test covers the case. (2) The first colour scaling made almost everything yellow; now the brightest 1 % saturate. (3) The pixel check compared semi-transparent bars with the exact theme colour; it now tests for clearly green or red.

![[2026-11-30-s18-live-heatmap.png]]

**Not verified:** Firefox and Safari; phones and touch zoom; a recording of more than a few minutes (the 15-minute merge and 4-hour limit are covered by unit tests only); behaviour when Binance closes the connection after 24 hours; regions where Binance is blocked.
