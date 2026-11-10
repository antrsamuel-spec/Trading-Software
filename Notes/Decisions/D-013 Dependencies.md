---
id: D-013
date: 2026-11-09
status: active
tags: [decision]
---

# D-013: Dependencies

Index: [[DECISIONS]] · Decided 2026-11-09

> **In plain words:** Every outside software piece is pinned to an exact version so results can be repeated.

**Decision:** Eight direct dependencies, justified one by one in `requirements.in`. `requirements.txt` pins all 43 packages exactly. Databento's 12 additions are separate and installed only when a key is set; they change no core pin.
**Known warning:** Starlette deprecates `httpx` for its test client in favour of `httpx2`. It only affects tests and the pins keep it stable.

**Update 2026-11-09:** `httpx` was replaced by `httpx2` 2.16.0, which removes the Starlette deprecation warning. All tests pass and there are now 44 pins. The environment is rebuilt from empty when pins change ([[D-025 Environment rebuilt from empty when pins change|D-025]]).
