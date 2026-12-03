---
id: F-074
date: 2026-12-03
tags: [finding]
---

# F-074: Live chart checks fail on main too

Session: [[2026-12-03 S22 Order flow course]] · Fixed in [[2026-12-03 S23 Trader academy]] ([[D-105 Background loading in short slices|D-105]])

> **In plain words:** charts could freeze for a minute or more on busy days. Found by four failing browser checks and fixed.

**Causes:**
- In the browser, background footprint loading downloaded a whole hour of trades in one step, with pauses. The engine does one thing at a time, so every chart waited.
- Near Binance's request limit the engine slept for up to a minute.
- HTTP errors were read as data in the browser (pyodide-http does not raise them): "too many requests" ended in a Python error, and background loading stopped; a missing daily file did not look missing.

**Fix:** [[D-105 Background loading in short slices|D-105]].

**Not affected by this fix:** a live footprint the user asks for still loads its newest 30 minutes in one step, so charts can wait for that.
