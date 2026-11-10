---
id: F-021
found: 2026-11-10
area: ui
tags: [finding]
---

# F-021: Vite 8 needs only 45 npm packages

Index: [[Findings]]

> **In plain words:** The web toolkit turned out to be small, about 900 files.

**What:** React, Vite 8, TypeScript, Vitest and Lightweight Charts install as 45 packages and 920 files.

**Why it matters:** Much smaller than the tens of thousands assumed in D-002; the vault concern was overstated, though building outside it is still tidier.

**Evidence:** `npm install` in the build workspace, 2026-11-10.

**Related:** [[D-028 React frontend built outside the vault]]
