---
tags: [session]
date: 2026-11-16
---

# 2026-11-16 S14 Layouts and colours

Up: [[Index]] · Plain English: [[PE-S14 Session 14 story]]

> **In plain words:** an Appearance page with five layouts, six colour themes and a colour picker for every colour.

**Owner request:** "add different layout options for the application for more customization. Just templates for now. Additionally, add color customization for everything, including app colors."

**Done:** `theme.ts` (live palette, presets, layouts, CSS variables, version), `components/AppearanceTab.tsx`, `App.tsx` (navigation placed by layout, gear tab), all charts re-apply colours live, stylesheet free of literal colours ([[D-087 Layout templates and colour customisation|D-087]]).

**Problem found:** [[F-058 Equity charts went blank after a colour change|F-058]]

**Branch:** `layout-templates`, on top of `timeframes-and-live-footprint`.

**Verification:** [[2026-11-16 S14 Verification]]
