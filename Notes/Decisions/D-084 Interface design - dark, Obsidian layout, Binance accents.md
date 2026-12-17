---
id: D-084
date: 2026-11-15
status: active
tags: [decision, ui]
---

# D-084: Interface design - dark, Obsidian layout, Binance accents

Index: [[DECISIONS]] · Decided 2026-11-15 · Session: [[2026-11-15 S12 Interface design]]

Changed by [[D-132 A quieter, professional design|D-132]].

> **In plain words:** the app now looks like a calm, very dark workspace (like Obsidian) with Binance-style yellow as the only highlight colour, and clean modern fonts.

**Decision:**
- Layout: a slim icon ribbon on the left for the seven sections (Obsidian-style), a quiet top bar showing the current section, content in thin-bordered dark panels.
- Palette: near-black backgrounds (#07080a, panels #0c0d10), warm white text used sparingly, Binance yellow #f0b90b as the single accent (orange #f7931a as a second series colour), Binance green #0ecb81 / red #f6465d for up/down. Warnings and statuses are thin coloured left edges on dark tinted backgrounds instead of solid blocks.
- Fonts: Space Grotesk (interface) and JetBrains Mono (numbers, tables, chart axes), both OFL-licensed, bundled through the npm packages `@fontsource-variable/space-grotesk` and `@fontsource-variable/jetbrains-mono` (pinned 5.3.0) so the app works offline and nothing is fetched from a font CDN.
- One source of truth: CSS variables in `styles.css` and the same values in `frontend/src/theme.ts` for the canvas charts (which cannot read CSS). No colour is hard-coded anywhere else; frontend tests compare colours against the palette.

**Why:** owner request (2026-11-15): Obsidian-inspired, high-tech but minimal, very dark, black with yellow-orange like Binance, minimalist hints of white/yellow, clean futuristic fonts. Two new dependencies are justified because system fonts cannot give that look and loading fonts from the internet would break offline use.
