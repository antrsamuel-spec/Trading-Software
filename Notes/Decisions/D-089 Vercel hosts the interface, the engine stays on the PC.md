---
id: D-089
date: 2026-11-16
status: superseded-in-part
tags: [decision, deploy]
---

# D-089: Vercel hosts the interface, the engine stays on the PC

Index: [[DECISIONS]] · Decided 2026-11-16

> **In plain words:** the website part of the app lives on Vercel; the part that downloads data and runs backtests keeps running on the owner's PC, and Vercel forwards every data request to it through a fixed Tailscale Funnel address.

**Decision:** `frontend/vercel.json` rewrites `/api/*` to the engine's Tailscale Funnel address (`https://desktop-gmv23ki.taila2f5fe.ts.net`, permanent; started with `tailscale funnel --bg 8000`, which survives reboots). First version used a Cloudflare quick tunnel, whose address changed on every restart. Vercel project: Root Directory `frontend`, framework Vite, output `dist`.

**Why:** the engine needs a disk cache, background loaders and requests that run for minutes; Vercel functions are short-lived with no lasting storage. A rewrite (rather than a configurable API address) needs no CORS change in the engine.

**Limits:** the PC must be on and the app running. There is no login: anyone with the link can use the app.

**Evidence:** `https://encountered-telephony-patch-champagne.trycloudflare.com/api/meta` answered 200 on 2026-11-16 before the file was added; the Tailscale address answered 200 the same day.

**Update 2026-11-30:** the engine now runs in the visitor's browser ([[D-092 The engine runs in the visitor's browser|D-092]]); Vercel still hosts the files, the Funnel relay is no longer used.
