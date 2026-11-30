---
id: F-066
found: 2026-11-30
area: interface
tags: [finding]
---

# F-066: A slow load left the previous coin's prices under the new coin's name

Index: [[Findings]] · Decision: [[D-092 The engine runs in the visitor's browser|D-092]]

> **In plain words:** when you switched from Bitcoin to Ether, the chart already said "ETH" while it still showed Bitcoin's prices, until Ether's data arrived. Now the chart stays empty until the right data is there.

**What:** the Chart tab passed the new selection's name to the chart, but kept the previous bars (`payload`) until the new request finished. The readout showed "ETH 5m … C 59995.2" (Bitcoin's close). The freshness check was also asked about Bitcoin's time stamp under Ether's name. The bug existed before; loads in the browser are slower, so the browser check caught it (`ui_check.mjs`: "picking ETH shows ETH's own prices").

**Fix / consequence:** `ChartTab` shows bars, freshness, continuity, data credit and cache line only when the bars' symbol and timeframe match the selection (`shown`); otherwise the chart is empty and the badge waits. This applies the rule already written in the code ("never leave another selection's candles under this selection's name") to the loading moment too, and the freshness rule (CLAUDE.md rule 3).

**Evidence:** [[2026-11-30 S17 Verification]].
