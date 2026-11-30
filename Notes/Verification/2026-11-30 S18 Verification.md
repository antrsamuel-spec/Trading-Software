---
tags: [verification]
date: 2026-11-30
---

# 2026-11-30 S18 Verification

Up: [[Index]] · Session: [[2026-11-30 S18 Heatmap and chart layouts]]

> **In plain words:** what was run to check the heatmap, and what was not checked.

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


