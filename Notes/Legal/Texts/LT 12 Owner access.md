---
tags: [legal, legal-text]
legal_text: owner
source: frontend/src/legal/docs/12-owner.legal
---

# Owner access

> **In plain words:** For the site owner: how the site sees you, and signing in on the public site.

Up: [[Legal Texts Index]] · Previous: [[LT 11 Accessibility|Accessibility]]

*The exact text visitors see in the app's Legal tab. Values in «» come from `config/legal.toml`. Edit the source file, then run `node scripts/legal_texts.ts`.*

Visitors of the public site get a read-only view without the data that is licensed for the owner's personal use ([[LT 08 Data sources|Data sources]]). The site owner can sign in with the **owner access code** to use everything, as on their own computer.

- The code is shown in the console window when the app starts, and saved in the app's data folder (`access_code.txt`). It is never part of the website.
- Entering it here stores it in this browser only ([[LT 07 Browser storage|Browser storage]]). Use **Sign out** on shared computers.
- After 10 wrong codes, further attempts are blocked for 15 minutes.
