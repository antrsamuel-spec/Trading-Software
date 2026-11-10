---
id: F-017
found: 2026-11-10
area: ui
tags: [finding]
---

# F-017: Windows can serve js files as plain text

Index: [[Findings]]

> **In plain words:** Windows labelled the page's program file as plain text, so the browser refused to run it and showed nothing. The server now labels it correctly.

**What:** On this machine Python's `mimetypes` reported `.js` as `text/plain` (it reads the Windows registry). Browsers refuse to run a module script with that type, so the React page stayed blank, with no JavaScript error.

**Why it matters:** Fixed by registering the correct types in `api/app.py`; a test checks the header. The browser check now also records browser-level errors.

**Evidence:** Blank page in headless Edge; `curl -I` showed `content-type: text/plain`, 2026-11-10.

**Related:** [[D-028 React frontend built outside the vault]]
