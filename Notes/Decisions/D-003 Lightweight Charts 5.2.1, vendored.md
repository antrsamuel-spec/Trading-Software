---
id: D-003
date: 2026-11-09
status: active
tags: [decision]
---

# D-003: Lightweight Charts 5.2.1, vendored

Index: [[DECISIONS]] · Decided 2026-11-09

> **In plain words:** The charting library was stored inside the project. It now comes through npm instead (D-028).

**Decision:** The standalone production bundle is stored in `web/vendor/`.
**Why:** Pinned, works offline, needs no npm. Version 5 has native panes for the volume pane. Tarball SHA-512 matched the npm registry's integrity value. The Apache-2.0 licence is alongside it and the TradingView attribution logo stays on.
