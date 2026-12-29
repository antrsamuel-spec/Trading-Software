---
id: D-184
date: 2026-12-29
status: active
tags: [decision, testing]
---

# D-184: The browser check can run as five parts side by side

Index: [[DECISIONS]]

> **In plain words:** the long automatic test of the app now runs as five smaller tests at the same time, so it takes less than half as long.

## Decided
- `node scripts/ui_check_parallel.mjs <url> <folder> [url-with-sign-in] [parts]` splits `ui_check.mjs` at its `// @part` marks; each part starts in a browser of its own after the shared opening steps.
- A step must stay in the part that creates what it looks for.
- The sign-in server must build into a folder of its own, or it replaces the ordinary build.
- Run alone, `ui_check.mjs` still does everything in one go. Under five browsers, waits on live data can run out: rerun the failing part.
