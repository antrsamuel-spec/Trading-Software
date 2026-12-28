---
id: F-116
found: 2026-12-25
area: ui
tags: [finding]
---

# F-116: No second try after a missed start

Index: [[Findings]] · Phase: [[Phase 60 - Edge Lab]] · Related: [[F-114 A quiet market was called not live]]

> **In plain words:** if the internet was gone at the moment the app started, only Bitcoin and Ether were listed until you reloaded the page. Now the app keeps trying by itself.

**Found** when this computer lost its connection during the full browser check of phase 59. Charts ask again on their own; the list of markets did not.

**Fixed** in `frontend/src/App.tsx`: it asks again after 10, 20, 40 and then every 60 seconds, says so in the message, and the message goes away when the list has arrived.

**Evidence:** a browser check starts the app with Binance blocked, then lets it through and waits for the list and the chart without a reload.
