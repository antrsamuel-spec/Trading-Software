---
id: D-087
date: 2026-11-16
status: active
tags: [decision, ui]
---

# D-087: Layout templates and colour customisation

Index: [[DECISIONS]] · Decided 2026-11-16 · Session: [[2026-11-16 S14 Layouts and colours]] · Extends [[D-084 Interface design - dark, Obsidian layout, Binance accents|D-084]]

> **In plain words:** an Appearance page (gear at the bottom of the ribbon) lets you pick one of five layouts, one of six colour themes, and change any single colour; everything, charts included, updates immediately and is remembered.

**Decision:**
- **Layout templates (templates only, as requested):** Ribbon (default), Wide sidebar (names + one-line descriptions), Top tabs (no ribbon), Compact (icons only, tighter spacing), Focus (icons only, no page hints or footer). Implemented as `data-layout` on `<html>` plus CSS; the same navigation is placed in the ribbon or the top bar, so element IDs never change.
- **Themes:** Binance Dark (default), Obsidian Purple, Midnight Blue, Terminal Green, Graphite, Paper (light).
- **Custom colours:** 14 colours cover the whole app: background, panels, inputs, borders (2), chart grid, text (3), accent, second accent, gains, losses, neutral. Derived tints (soft backgrounds, button text colour, hover colours, overnight shading) are calculated from them, so a custom accent or a light theme stays readable (text on the accent switches between black and white by brightness).
- **Mechanics:** `theme.ts` keeps the colours in use, writes CSS variables, and bumps a version; every canvas chart re-applies its colours on a version change without losing its view. Saved in this browser (localStorage, key `appearance.v1`), applied before the first paint; invalid saved values are ignored. "Reset colours" and "Restore all defaults" buttons.

**Why:** owner request (2026-11-16): more customisation, layout templates for now, colour customisation for everything including app colours.
