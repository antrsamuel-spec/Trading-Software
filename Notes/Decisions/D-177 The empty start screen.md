---
id: D-177
date: 2026-12-29
status: active
tags: [decision, workspace, design]
---

# D-177: Charts and Terminal start empty

Index: [[DECISIONS]] · Workspace stage W1 (`docs/WORKSPACE.md`)

> **In plain words:** a new visitor sees a black screen with OBRIUM on it, not a chart. They open what they want, and can make that screen their own.

## Decided
- A new installation, a new chart tab and a screen whose last window was closed are empty. A saved arrangement comes back as it was.
- Black with OBRIUM in white by default. Its boxes set the text, second line, clock, colour, moving background and how an uploaded file is shown.
- An uploaded picture or video stays in this browser's database and is never sent anywhere; "delete everything" removes it. SVG is refused because it can carry code. Up to 200 MB.
- The security policy now also allows pictures and videos made inside the page (`blob:`), nothing from other sites.
- A lesson or a typed command opens the window it needs.

## Not yet
Free-floating windows (W2), more kinds of window (W3), deeper settings (W4).
