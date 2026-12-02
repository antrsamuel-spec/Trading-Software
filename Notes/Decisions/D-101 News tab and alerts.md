---
id: D-101
date: 2026-12-02
status: active
tags: [decision, news, data, privacy]
---

# D-101: News tab and alerts

Index: [[DECISIONS]] · Decided 2026-12-02 · Plain English: [[PE-33 News and alerts]] · Phase: [[Phase 17 - News]] · Finding: [[F-073 Newsroom posts are live and free but later than the price|F-073]]

> **In plain words:** the Calendar tab became News. Big news, and sudden price jumps, fill a quarter of the screen on every tab.

**Owner request (2026-12-02):** rename Calendar to News with a calendar and a latest-news section; major news fills "a fourth of the right screen, no matter what tab", with title, link and first paragraph.

**Decision:**
- **Source:** public posts of 15 newsrooms on Bluesky, by permanent account id. A WebSocket pushes them; one newsroom is also checked every 10 s, which notices a quiet stream.
- **Major:** about markets and marked as breaking, or an event reported by two newsrooms within 15 minutes. One alert per story in 2 hours; nothing older than 5 minutes.
- **Text shown:** title, the newsroom's own short summary, link. The article itself cannot be loaded (blocked for other websites, and copyright).
- **Sudden moves added** (not requested): the owner's own example shows the headline comes too late (F-073). 24 prices; 2 % coins, 2.5 % stocks, 1 % funds, within 60 s. Can be switched off.
- **Privacy:** Bluesky receives the visitor's IP address, so the first-visit notice returns (terms 2.1, privacy 2.4). Three hosts added to the CSP. New key `news.v1`.

**Rejected:** our own server fetching news (the operator would handle visitors' requests and publishers' texts, D-094); accounts without a newsroom's own domain; direction or advice.
