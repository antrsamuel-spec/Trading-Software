---
id: D-094
date: 2026-11-30
status: active
tags: [decision, legal, privacy]
---

# D-094: Direct connections, consent first, new legal model

Index: [[DECISIONS]] · Decided 2026-11-30 · Research: [[LG-37 The browser engine - legal consequences]] · Plain English: [[PE-27 The app runs in your browser]]

> **In plain words:** each visitor's browser now fetches market data itself, for that visitor's own use, and only after they confirm the first-visit notice. The site's operator never handles the data or the visitor's requests.

**Decision:**
- **Direct, not relayed.** The worker calls `fapi.binance.com`, `data.binance.vision` and `www.deribit.com` directly (all send CORS headers). The operator stores, relays and redistributes nothing; the visitor obtains the data under the providers' terms for personal, non-commercial use. This replaces the owner-only data gate for the website ([[LG-32 Public visitors - owner-only data and read-only|LG-32]]).
- **Consent first.** The engine starts without contacting anyone but our host; `connect_markets` runs only after the first-visit notice ("I understand, load market data") is confirmed. The notice now says the program runs in the browser and that Binance and Deribit receive the visitor's IP address.
- **CSP** `connect-src 'self' https://fapi.binance.com https://data.binance.vision https://www.deribit.com`, plus `'wasm-unsafe-eval'` for WebAssembly and `worker-src 'self'` (`legal.py`, `frontend/vercel.json`). Nothing else can be contacted.
- **Owner access removed from the interface** (no owner page, no `access.code` key): there is nothing to unlock any more. The server keeps its code for its API (`X-Access-Code`).
- **Legal texts 2.0** (`config/legal.toml`: terms 2.0, privacy 2.0, 2026-11-30): overview, terms §§ 1, 3, 5, 6, 7, privacy (no operator processing; Vercel; direct connections; transfers outside the EU), storage (IndexedDB), data sources (visitor's own use; availability by country), licences (Pyodide, CPython and 22 Python packages that run in the browser), trademarks. The first-visit notice reappears because the terms version changed.
- **Clearing site data** also deletes the engine's IndexedDB database.

**Why:** a browser engine changes who processes what. Fetching on the visitor's behalf, before they know, would be a surprise transfer of their IP address to Binance and Deribit; asking first keeps the privacy policy truthful.

**Not legal advice:** see [[LG-00 Read this first - not legal advice]].
