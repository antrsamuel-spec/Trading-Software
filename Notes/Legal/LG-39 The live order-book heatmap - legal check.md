---
tags: [legal]
date: 2026-11-30
---

# LG-39: The live order-book heatmap - legal check

Up: [[Legal Index]] · Decision: [[D-098 Live order-book heatmap|D-098]] · Previous: [[LG-38 The liquidity heatmap - legal check|LG-38]]

> **In plain words:** the live heatmap talks to one more Binance address, so the security rules and the privacy policy now name it; nothing is saved.

- **Source:** Binance's public market-data WebSocket streams (order-book changes, aggregated trades), under Binance's Terms of Use for live data, like the REST order book already used ([[LG-19 Binance data|LG-19]]). Received by the visitor's browser for their own use (D-094); the operator relays and stores nothing.
- **New host:** `wss://fstream.binance.com`, added to the Content Security Policy `connect-src` (`src/tradinglab/legal.py`, `frontend/vercel.json`). The browser check now also records WebSocket connections and fails if any other host is contacted.
- **Privacy policy 2.2** (`06-privacy.legal`, `config/legal.toml`): names the continuous connection, when it closes (about two minutes after leaving the chart) and that what it receives stays in memory. Same controller situation as before: Binance is an independent controller; Art. 6(1)(b) and (f) GDPR. The first-visit notice does not reappear (only a terms change does); the connection is only opened after the notice was confirmed.
- **Storage:** none. The recording lives in memory; the chart settings use the existing key `chart.workspace.v1`.
- **Data sources text** (`08-data-sources.legal`) names the live stream.
- **Name:** the feature is described by what it does; no third-party product name in the app (F-062).
