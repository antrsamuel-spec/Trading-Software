---
tags: [session]
date: 2026-12-21
---

# 2026-12-21 S57 Globe, 3D and chart backgrounds

Up: [[Index]] · Phase: [[Phase 54 - Globe, 3D and Chart Backgrounds]] · Decision: [[D-140 A globe, depth and quiet skies|D-140]] · Previous: [[2026-12-20 S56 Footprint numbers and the account region]] · Plain English: [[PE-S57 Session 57 story]]

> **In plain words:** the globe needed three corrections before its poles looked right.

- The owner confirmed every Supabase and Vercel step, including the data processing agreement.
- Globe, first look: a pale ring around the North Pole. Two wrong guesses first (grid lines in the map, the map's blur near the poles; both changed anyway, for sharpness), then the cause: Russia's outline crosses the date line and was drawn straight across the flat map. Fixed in the map converter.
- The chart-background previews were empty: they were drawn while the Appearance page was still hidden. They now draw once they have a size.
- Final check: two full runs. First: 523 of 524 passed; the drawing bar landed in the wrong place because the new section transition kept its transform after ending (fixed: fill mode backwards). Second: the drawing bar passes; 523 of 525 passed, the 2 failures were the European Central Bank's data service answering slowly without its sharing header (the euro yield curve, untouched by this phase); re-run alone, it passes with no errors. All new checks passed in both runs: dot sphere, leaning card, globe, country filter, clicking a country, moving night sky, None.
- The owner asked for the earth in black and white behind the start page instead of the sphere of dots. While doing it, a colour bug in the globe showed up: mixed colours were written as `rgb(...)` but read as hex, so the News globe's borders fell back to black. Fixed; borders now have their intended grey.
