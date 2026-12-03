---
id: D-105
date: 2026-12-03
status: active
tags: [decision, data]
---

# D-105: Background loading in short slices

Index: [[DECISIONS]] · Decided 2026-12-03 · Plain English: [[PE-36 From learner to trader]] · Finding: [[F-074 Live chart checks fail on main too|F-074]]

> **In plain words:** background downloads come in small pieces so that charts never wait long for them.

- Browser: at most 3 requests per step, 3 seconds between steps. An hour is stored only when complete. Server: unchanged.
- The browser engine never sleeps. Near the limit only background work rests; over the limit the request fails at once with an explanation.
- HTTP errors are raised in the browser, as on the server.
