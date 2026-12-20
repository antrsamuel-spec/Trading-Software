---
id: D-138
date: 2026-12-20
status: active
tags: [decision, accounts, privacy]
---

# D-138: Accounts and a start page

Index: [[DECISIONS]] · Plain English: [[PE-69 A front door]] · Phase: [[Phase 52 - Accounts and Start Page]] · Previous: [[D-137 Your own long history|D-137]] · Touches: [[LG-14 Browser storage, cookies and consent|LG-14]]

> **In plain words:** you sign in first, then choose Terminal, Charts or Academy.

**Reason:** owner request: a login and sign-up screen, a start page, and a cleaner app.

| Choice | Why |
|---|---|
| Accounts with Supabase (the owner supplied the keys), by plain web requests | The site has no server. No new program library is needed |
| Email and password only | The least personal data that works |
| Only the publishable key goes into the page; the build stops if another key is entered. The secret key stays in `.env` and is used by nothing | Everything in the page can be read by visitors |
| `.env` is kept out of git and out of the notes log | The notes are public and record every changed file |
| Signing in opens the app; it is not a lock | The program files are public. Anything secret would have to be protected in the database |
| News and all strategy tools belong to **Terminal**; **Charts** and **Academy** stand alone; Legal and Appearance are in all three | The owner named three places. The tools work together with the terminal's panels |
| **Start** and the browser's back button lead to the start page; a reload keeps the place | The usual way to move around |
| Strategies, notes and settings stay in the browser | Nobody asked to store them; it would need a new privacy basis |
| Legal texts are readable without an account | The imprint must be easy to reach |
| Without a project address the app opens without an account | It must not lock its owner out |
