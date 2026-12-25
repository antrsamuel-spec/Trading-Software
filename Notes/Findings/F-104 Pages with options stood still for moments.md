---
id: F-104
found: 2026-12-25
area: browser
tags: [finding]
---

# F-104: Pages with options stood still for moments

Index: [[Findings]] · Phase: [[Phase 58 - Options Desk and World]] · Builds on: [[D-124 Market monitor and fluid charts|D-124]]

> **In plain words:** with option pages open, everything on the screen froze for a moment many times a minute. Now the calculations run in small pieces, and prices keep moving.

**What:** in the test build of the app (1920 × 1080), the options desk stood still 21 times in 20 seconds for more than 50 milliseconds, 1.3 seconds altogether. The what-if map (GRK) for seven days froze the page for 0.7 seconds, twice a minute. Live prices do not move in such moments.

**Causes:**
- Every number and every date on the page built its own formatter. Building one takes far longer than using it.
- RGM went through all trades of a day again whenever a price changed.
- The what-if map worked out about 900 options for each of its 12,000 points from the start.

**Fix:**
- `format.ts` builds each kind of formatter once and keeps it.
- RGM works out the trades of the day every 15 seconds.
- `sweep()` in `options/exposure.ts` prepares every option once for all prices, and a call and a put of the same strike together. The result is the same; a test compares it for every measure.
- `gradual.ts`: when only the numbers are newer, GXF and GRK work a few milliseconds at a time. The last picture stays until the new one is ready.

**Evidence:** measured again for 64 seconds each. Options desk: 3 pauses over 50 milliseconds, the longest 62. GRK for seven days, its landscape, GXF, GXM and GLOB: none. The other five desks had none before. Tests in `exposure.test.ts`, `field.test.ts` and `logic.test.ts`.
