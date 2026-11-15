---
tags: [session]
date: 2026-11-15
---

# 2026-11-15 S12 Interface design

Up: [[Index]] · Plain English: [[PE-S12 Session 12 story]]

> **In plain words:** the whole interface got a new look: very dark, Obsidian-like layout, Binance-yellow accents, modern fonts.

**Owner request:** "an Obsidian like inspired design style, with a high tech, low minimalistic design ... a black yellowish orange color palette like binance ... very dark, with minimalist hints at white or yellow ... clean fonts that look futuristic ... Simple, but stylish."

**Done:**
- `frontend/src/theme.ts` and the rewritten `styles.css`: one palette and font set ([[D-084 Interface design - dark, Obsidian layout, Binance accents|D-084]])
- `App.tsx`: left icon ribbon + top bar with the current section; `components/Icons.tsx`: thin line icons
- Every chart (candles, footprint, delta, equity, gamma, research and robustness charts) uses the palette ([[F-055 Chart colours were scattered through the code|F-055]])
- Fonts bundled via npm (pinned), no internet needed

**Unchanged:** all features, element IDs and numbers; only the look changed.

**Branch:** `ui-theme`, from `main` (Phase 9 merged).

**Verification:** [[2026-11-15 S12 Verification]]
