---
id: F-026
found: 2026-11-10
area: verification
tags: [finding]
---

# F-026: A browser check read Bitcoin's close as 5

Index: [[Findings]]

> **In plain words:** An automatic check misread Bitcoin's price because of the letter C in 'BTC'. It now reads the price from the right spot on the page.

**What:** The check looked for 'C ' followed by a number in the readout text. 'BTC 5m' contains 'C 5', and the readout's pieces run together ('...72862.0C 72905.2'), so no text pattern was reliable. It now reads the close from its own page element.

**Why it matters:** The check had passed for ES and NQ only because their names don't end in C. A real bug in the check, found because it failed.

**Evidence:** Browser check output, 2026-11-10.

**Related:** [[D-045 Footprint windows - live up to 30 minutes, or a past day]]
