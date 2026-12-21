---
id: D-141
date: 2026-12-21
status: active
tags: [decision, design, privacy]
---

# D-141: A name on the start page

Index: [[DECISIONS]] · Plain English: [[PE-72 The app greets you by name]] · Phase: [[Phase 55 - A Name on the Start Page]] · Previous: [[D-140 A globe, depth and quiet skies|D-140]] · Builds on: [[D-138 Accounts and a start page|D-138]]

> **In plain words:** type your name under Appearance, and the start page asks where you want to go by name.

**Reason:** owner request.

| Choice | Why |
|---|---|
| The name is step 5 of Appearance | The owner asked for it in appearance or settings; the earlier step numbers in the lesson stay right |
| Stored with the appearance (`appearance.v1`) in this browser, not in the account | No personal data leaves the device. Consequence: each browser needs the name once, unless a SAVE file is loaded there |
| Without a name the question stays "Where do you want to go?" | The name is optional |
| At most 40 characters, extra spaces removed | The heading stays readable |
| "Restore all defaults" keeps the name | It resets the look, and a name is not part of the look |
| Typing a name does not redraw the charts | Only colours and layout need that |
| Storage page updated; privacy version 2.19 | A name is personal data, even when it stays in the browser |
