---
tags: [phase]
phase: 55
---

# Phase 55 - A Name on the Start Page

Up: [[Index]] · Decision: [[D-141 A name on the start page|D-141]] · Session: [[2026-12-21 S58 A name on the start page]] · Plain English: [[PE-72 The app greets you by name]]

> **In plain words:** type your name under Appearance, and the start page asks where you want to go by name.

Branch `phase-55-name`.

## What was added
- **Appearance, step 5 "Your name"** (`AppearanceTab.tsx`, field `ap-name`); Preview is now step 6.
- **Start page:** "Where do you want to go, Ada?" (`greeting()` in `frontend/src/theme.ts`, `StartPage.tsx`).
- **Texts:** lesson [[AC E1.1 Layouts, colours and the Academy itself]], storage page, privacy 2.19.

## Verification
- 870 Python and 335 frontend tests passed (1 new, for the greeting).
- In a real browser: the name appears, and is still there after a reload; screenshots looked at.
- **Full `ui_check.mjs`:** 525 checks passed, 0 failed, no browser errors. The US economy figures were not compared: the bureau's 25 questions of the day were used up.

## Limits
- The name is not shared between browsers or devices.
