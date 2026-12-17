---
id: F-088
found: 2026-12-17
area: interface
tags: [finding]
---

# F-088: Tables cut links in half

Index: [[Findings]] · Phase: [[Phase 45 - One Design]]

> **In plain words:** the table on the first Legal page showed code instead of links. Fixed.

**What:** table cells are separated by `|`, and links are written `[[page|label]]`. The link was split at its own `|`.

**Found by:** looking at the screenshot.

**Fix / consequence:** the split ignores a `|` inside a link.

**Evidence:** the Legal page shows ten working links.
