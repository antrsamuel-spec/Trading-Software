---
id: F-076
date: 2026-12-09
tags: [finding, chart]
---

# F-076: Black screen when adding indicators

Session: [[2026-12-09 S26 Black screen fix]] · Plain English: [[PE-40 No more black screen]]

> **In plain words:** adding or changing an indicator while live candles were on made the whole page go black until a reload. Fixed.

**Cause:** live candles update the newest bars. When the indicator list changed, the update code started again from the last loaded bar and wrote older bars onto a series that already held newer ones. The chart library throws "Cannot update oldest data". The first update runs inside a React effect, and the app had no error boundary, so React removed the whole page.

**Reproduced:** a browser script adding each of the 9 indicators with live candles on: 8 of 9 blanked the page (2026-12-09).

**Fix:**
- `chart/safeUpdate.ts`: every live update (candles, indicators, live screen) skips points older than the series' newest point.
- `components/Guard.tsx`: every tab and every chart is wrapped in an error boundary. A future error shows a message with Retry in that part only.

**Checked elsewhere:** all chart types, all timeframes, the 2- and 4-chart layouts and every tab, with indicators and live candles on: 40/40 checks, no browser errors. A permanent check was added to `ui_check.mjs`.
