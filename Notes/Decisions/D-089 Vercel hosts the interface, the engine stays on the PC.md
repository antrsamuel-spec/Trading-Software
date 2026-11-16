---
id: D-089
date: 2026-11-16
status: active
tags: [decision, deploy]
---

# D-089: Vercel hosts the interface, the engine stays on the PC

Index: [[DECISIONS]] · Decided 2026-11-16

> **In plain words:** the website part of the app lives on Vercel; the part that downloads data and runs backtests keeps running on the owner's PC, and Vercel forwards every data request to it through a Cloudflare tunnel.

**Decision:** `frontend/vercel.json` rewrites `/api/*` to the engine's tunnel address. Vercel project: Root Directory `frontend`, framework Vite, output `dist`.

**Why:** the engine needs a disk cache, background loaders and requests that run for minutes; Vercel functions are short-lived with no lasting storage. A rewrite (rather than a configurable API address) needs no CORS change in the engine.

**Limits:** the quick tunnel address changes whenever `cloudflared` restarts, so `vercel.json` must be updated and pushed each time (a named tunnel or a hosted engine avoids that). The PC must be on. There is no login: anyone with the link can use the app.

**Evidence:** `https://encountered-telephony-patch-champagne.trycloudflare.com/api/meta` answered 200 on 2026-11-16 before the file was added.
