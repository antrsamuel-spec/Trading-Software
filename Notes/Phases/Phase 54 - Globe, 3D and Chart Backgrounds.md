---
tags: [phase]
phase: 54
---

# Phase 54 - Globe, 3D and Chart Backgrounds

Up: [[Index]] · Decision: [[D-140 A globe, depth and quiet skies|D-140]] · Session: [[2026-12-21 S57 Globe, 3D and chart backgrounds]] · Plain English: [[PE-71 A globe for the news]]

> **In plain words:** a globe for the news, depth on the start page, and quiet moving chart backgrounds.

Branch `phase-54-globe-3d`.

## What was added
- **Globe** (News page, above the headlines): drag to turn, scroll or +/− to zoom, click a country; countries in the headlines glow; a country list beside it. Files: `frontend/src/news/globe.ts`, `countries.ts`, `world.json`, `frontend/src/components/NewsGlobe.tsx`, `scripts/world_map.mjs`.
- **3D:** `frontend/src/account/Orbit.tsx` (the earth in black and white; first a sphere of dots, replaced at the owner's request), leaning cards in `StartPage.tsx` and `account.css`, sections that come forward (`App.tsx`).
- **Chart backgrounds:** `frontend/src/chart/sky.ts`, Appearance step 4, `PriceChart.tsx` (see-through chart over the background).
- **Texts:** lessons [[AC 4.10 News and sudden moves]] and [[AC E1.1 Layouts, colours and the Academy itself]]; licences (Natural Earth, world-atlas), accessibility, storage; privacy 2.18.

## Verification
- Frontend tests: 334 passed (5 new in `globe.test.ts`: turning and finding a place, the map data, country rules).
- Screenshots looked at: globe from the front, both poles, a chosen country, the start page with a leaning card, all four backgrounds and the Appearance previews.
- **Full `ui_check.mjs`:** two full runs. First: 523 of 524 passed; the drawing bar landed in the wrong place because the new section transition kept its transform after ending (fixed: fill mode backwards). Second: the drawing bar passes; 523 of 525 passed, the 2 failures were the European Central Bank's data service answering slowly without its sharing header (the euro yield curve, untouched by this phase); re-run alone, it passes with no errors. All new checks passed in both runs: dot sphere, leaning card, globe, country filter, clicking a country, moving night sky, None. After the start page got the earth in black and white, a third full run: all 525 checks passed, no browser errors.

## Limits
- The globe needs WebGL 2; without it the page says so and the country list still works.
- The country rule is simple. Newsrooms mostly write about a few large countries, so most countries have no headlines at a given moment.
- Small countries and islands removed by the simplification cannot be clicked (9 of 239).
