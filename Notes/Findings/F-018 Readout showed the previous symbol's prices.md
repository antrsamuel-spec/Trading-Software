---
id: F-018
found: 2026-11-10
area: ui
tags: [finding]
---

# F-018: Readout showed the previous symbol's prices

Index: [[Findings]]

> **In plain words:** For a moment the screen showed one market's price under another market's name. Fixed, and now checked automatically.

**What:** After switching from ES to NQ, the readout said 'NQ 5m' but showed ES's price (7592) until something else redrew the page. The last bar was kept in a React ref updated after rendering, which doesn't trigger a redraw.

**Why it matters:** Exactly the kind of mislabelled data the project forbids. The readout now reads the newest bar straight from the data being drawn, and the browser check verifies NQ prices are near 28,000.

**Evidence:** Browser check output, 2026-11-10.

**Related:** [[D-028 React frontend built outside the vault]]
