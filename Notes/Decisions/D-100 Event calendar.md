---
id: D-100
date: 2026-12-02
status: active
tags: [decision, calendar, data]
---

# D-100: Event calendar

Index: [[DECISIONS]] · Decided 2026-12-02 · Plain English: [[PE-32 The calendar]] · Phase: [[Phase 16 - Live Charts and Calendar]] · Finding: [[F-072 No free news feed can be used from the browser|F-072]]

> **In plain words:** a tab with the big dates, a countdown, and the coins each one tends to move.

**Owner request (2026-12-02):** "add a calendar section with big news and what coin they might likely affect, updated live every second".

**Decision:**
- **Official dates in the program** (`calendar/events.ts`): Fed decisions and minutes, US consumer and producer prices, jobs, PCE, GDP to December 2027. The official sites (except BEA) do not let a website read them. Shown with the day they were checked; a warning after 45 days.
- **Live data** (`calendar/live.ts`): prices every second, funding every minute, Deribit option expiries every 5 minutes, Binance openings and closings every hour. A failing part is named and tried again each minute.
- **Affected coins:** the named coin, or for economic news eight large coins ranked by a measured number: average move per 1 % of Bitcoin over 499 hourly closes (least squares). Labelled ESTIMATE.
- **After an event:** price change after 5 and 60 minutes, on request.
- **Importance** is a rough judgement and labelled so. Options: 3 from $3 billion open, 2 from $0.5 billion.
- No direction, no advice. No new host.

**Rejected:** unofficial calendar feeds (no permission found, no browser access); paid calendar (owner asked for free data earlier); predicted direction (not knowable).
