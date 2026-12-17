---
tags: [work-session]
date: 2026-11-09
---

# 2026-11-09 S2: Improvements

Up: [[Index]] · Previous: [[2026-11-09 S1 Phase 1 build]]

> **In plain words:** a round of improvements that needed no help from the owner.

**Goal (owner's words):** "improve everything you can without my help first, and then tell me what you would need my help with." Also: document important things, not just progress; keep notes short.

**Scope chosen:** improve Phase 1 and the foundations. Phase 2 not started, because the brief says to stop between phases.

**Done**
- Notes split into one note per entry, decision and finding ([[D-027 One note per item, indexes regenerated|D-027]])
- Holiday calendar ([[D-020 Holiday calendar from secondary sources|D-020]])
- Provisional 15m/1h bars ([[D-021 Provisional bars from completed 5m bars|D-021]])
- Yahoo per-contract back-adjusted source ([[D-022 Yahoo per-contract source|D-022]])
- Yahoo roll markers ([[D-023 Yahoo's own rolls are recorded and marked|D-023]])
- Gap report ([[D-024 Gap report counts, never fills|D-024]])
- Clean environment rebuilds ([[D-025 Environment rebuilt from empty when pins change|D-025]])
- Solid shading ([[D-026 Session shading drawn as a chart primitive|D-026]])
- Range selector; `httpx2`; Databento check script; roll finder

**Incident:** the owner's running app (port 8000) held files, so the first clean rebuild failed partway and removed part of the shared environment. The owner's server kept running and was not stopped. All verification after that used a separate `TRADING_HOME`. The owner needs to restart the app once.

**Outcome:** 156 tests, 24/24 browser checks including a pixel check, 10/10 deliberate breaks caught.

**Changelog:** [[CL-20261109T220226Z]] and later entries that day

**Evidence:** [[2026-11-09 S2 Verification]] · **Open items:** [[Needs Owner]]
