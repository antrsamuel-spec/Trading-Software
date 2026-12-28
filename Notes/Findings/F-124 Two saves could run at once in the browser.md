---
id: F-124
found: 2026-12-28
area: web-app
tags: [finding]
---

# F-124: Two saves could run at once in the browser

Index: [[Findings]] · Phase: [[Phase 64 - Deeper Lessons]]

> **In plain words:** the website could start storing its files again before it had finished the last time. Nothing was lost, but the work was done twice.

**What:** the full browser check reported the runtime's warning "2 FS.syncfs operations in flight at once". The engine saves 1.5 seconds after the last request. On a busy computer, writing a large stored history takes longer, so the next save began while the last one was still writing.

**Fix:** a save now waits for the one before it (`frontend/src/engine/worker.ts`).

**Limit:** the warning depends on timing, so a passing check does not prove that it can never appear.
