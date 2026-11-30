---
tags: [legal]
date: 2026-11-30
---

# LG-38: The liquidity heatmap - legal check

Up: [[Legal Index]] · Decision: [[D-096 Liquidity heatmap from the order book and Binance's depth archive|D-096]] · Related: [[LG-37 The browser engine - legal consequences|LG-37]]

> **In plain words:** the heatmap uses the same Binance data the site already uses, fetched the same way by the visitor's own browser. The privacy policy, the storage list and the data-source list now mention it.

**Data and licences:**
- `GET /fapi/v1/depth` (fapi.binance.com): Binance's public live market data, under Binance's Terms of Use, as the live prices and trades already are ([[LG-19 Binance data|LG-19]]). Fetched by the visitor's browser for their own use (D-094).
- `bookDepth` daily files (data.binance.vision): Binance Vision dataset, CC BY-NC-SA 4.0, non-commercial; the chart's credit line already names it.
- No new host: the Content Security Policy is unchanged (fapi.binance.com and data.binance.vision were already allowed).

**Texts changed:**
- Privacy policy: the list of data requested directly from Binance now names "the order book". Version **2.1** in `config/legal.toml` (the first-visit notice only reappears when the terms change; the terms are unchanged).
- Storage (07): new row for the recorded order-book snapshots and the depth archive, with the 7-day automatic deletion.
- Data sources (08): Binance row names the order book and its daily depth archive.

**Not needed:** no personal data, no new recipient, no cookie; the recordings stay on the visitor's device and are deleted by "Clear all data stored by this site".

## Update 2026-11-30: chart layouts (D-097)

The Chart tab remembers its layout in the browser's local storage under `chart.workspace.v1` (number of charts, sizes, each chart's market, timeframe, heatmap, indicators and pane heights). It is a convenience setting that stays on the device, like `appearance.v1`: listed on the storage page (07), included in "Clear all data stored by this site" (`STORAGE_KEYS` in `legal/access.ts`; `frontend/src/legal.test.ts` fails if a key the code uses is not listed). No consent is needed for storage that is strictly necessary for a function the visitor asks for (§ 25 (2) TDDDG).
