---
tags: [verification]
date: 2026-11-15
---

# 2026-11-15 S12 Verification

Up: [[Index]] · Session: [[2026-11-15 S12 Interface design]]

> **In plain words:** the new look was checked in a real browser on every tab, and all automatic tests still pass.

| Check | Result |
|---|---|
| `python run.py test` | 524 Python tests passed; TypeScript clean; 32 frontend tests passed (colour tests now compare with the palette) |
| Fonts bundled | 8 woff2 files in the built app; no external font request |
| Hard-coded colours outside theme.ts / styles.css | none |
| `scripts/ui_check.mjs` | 77 PASS, 0 FAIL (the session-shading pixel check now expects the new colours) |
| Screenshots | every tab reviewed; fixes made: ribbon label width, search-box font, footprint price label colour |

## Screenshots

![[2026-11-15-s12-chart.png]]
![[2026-11-15-s12-footprint.png]]
![[2026-11-15-s12-gamma.png]]
![[2026-11-15-s12-backtest.png]]
![[2026-11-15-s12-builder.png]]
![[2026-11-15-s12-research.png]]
![[2026-11-15-s12-robustness.png]]
![[2026-11-15-s12-portfolio.png]]
