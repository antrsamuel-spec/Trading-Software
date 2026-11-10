---
id: D-002
date: 2026-11-09
status: active
tags: [decision]
---

# D-002: Static page instead of React + Vite + TypeScript

Index: [[DECISIONS]] · Decided 2026-11-09

> **In plain words:** Originally the screen was a simple web page with no build tools. Replaced by React in D-028.

**Decision:** FastAPI serves a plain HTML/CSS/JavaScript page with no build step.
**Why:** The project sits inside an Obsidian vault on OneDrive. `node_modules` would add tens of thousands of files for OneDrive to sync and thousands of stray Markdown files to the vault. It also removes a toolchain from the one-command start and leaves code a student can read directly.
**Cost:** No TypeScript checking. Revisit if the UI grows substantially in Phase 2.
