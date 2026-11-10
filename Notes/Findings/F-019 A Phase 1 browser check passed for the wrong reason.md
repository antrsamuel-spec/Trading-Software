---
id: F-019
found: 2026-11-10
area: verification
tags: [finding]
---

# F-019: A Phase 1 browser check passed for the wrong reason

Index: [[Findings]]

> **In plain words:** One of the earlier automatic checks would have passed even if the feature were broken. It was rewritten so it can actually fail.

**What:** The Phase 1 zoom check compared the readout at two different mouse positions, so it would pass even if zoom did nothing. Comparing the same point exposed it: zoom keeps the bar under the cursor fixed.

**Why it matters:** Checks can be wrong too. It now compares a point away from where the zoom is anchored.

**Evidence:** Rewriting the browser check for React, 2026-11-10.

**Related:** [[D-026 Session shading drawn as a chart primitive]]
