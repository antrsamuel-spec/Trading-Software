---
id: D-028
date: 2026-11-10
status: active
tags: [decision]
---

# D-028: React frontend built outside the vault

Index: [[DECISIONS]] · Decided 2026-11-10

> **In plain words:** The screen is now built with React, a popular toolkit for web pages, and TypeScript, which catches many mistakes before the page even runs. The building happens in a folder outside your notes so it doesn't clutter them.

**Decision:** The interface is React 19 + TypeScript 5.9 + Vite 8, source in `frontend/`. `run.py` copies the source to `%LOCALAPPDATA%\TradingSoftware\frontend-build`, installs the pinned npm packages there (`npm ci` from `package-lock.json`), and builds into `web-dist`, which FastAPI serves.

**Why:** The owner asked for React + TypeScript (2026-11-10). Keeping `node_modules` and build output outside OneDrive and Obsidian keeps the vault clean. Only 45 packages turned out to be needed ([[F-021 Vite 8 needs only 45 npm packages|F-021]]), so the worry in D-002 was overstated, but the separation costs nothing.

**Notes:** Requires Node.js 20.19+ or 22.12+. Without Node, the API runs and the page explains what to install. Supersedes D-002 and D-003 (the chart library now comes from npm, still pinned to 5.2.1).
