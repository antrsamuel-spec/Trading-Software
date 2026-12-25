---
tags: [legal, legal-text]
legal_text: accessibility
source: frontend/src/legal/docs/11-accessibility.legal
---

# Accessibility

> **In plain words:** How the site supports different needs, its known limits, and how to report problems.

Up: [[Legal Texts Index]] · Previous: [[LT 10 Trademarks|Trademarks]]

*The exact text visitors see in the app's Legal tab. Values in «» come from `config/legal.toml`. Edit the source file, then run `node scripts/legal_texts.ts`.*

This is a private, non-commercial site. It is not subject to the European Accessibility Act, but it aims to be usable by as many people as possible.

## What works

- All controls can be used with a keyboard; focused elements are outlined.
- Six colour themes, including a light theme, and every colour can be changed (Appearance tab). This helps people who find red and green hard to tell apart.
- Five layouts, including a compact one and a focus mode with fewer distractions.
- Charts have a text readout of the exact numbers for the bar under the cursor; results are also shown as tables.
- The globe on the News page has a country list next to it that works with the keyboard. On the world page of the Terminal tab, storms and earthquakes stand in tables below the globe, and the page of the straits lists all of them.
- Landscapes in 3D can be turned with the arrow keys, and the same page shows their numbers as a table or a flat chart.
- Moving backgrounds, the turning globes and the 3D effects stand still if your system asks for less motion.
- The Academy's lessons are text first, with diagrams as support.

## Known limits

- Charts are visual and are not fully described to screen readers.
- Some dense tables are hard to read on very small screens.

## Feedback

Please report barriers to «email from config/legal.toml».
