---
tags: [legal]
topic: LG-14
---

# LG-14 Browser storage, cookies and consent

Up: [[Legal Index]] · Group: C. Privacy · Previous: [[LG-13 Privacy policy contents|LG-13]] · Next: [[LG-15 Hosting chain - your PC, Tailscale, Vercel|LG-15]]

> **In plain words:** the site uses no cookies. It keeps a few settings in the browser that the visitor chose themselves, which is allowed without a consent banner.

## The rule

- § 25 TDDDG (Germany) and Art. 5(3) ePrivacy Directive: storing or reading information on a visitor's device (cookies **and** localStorage) needs consent, **unless** it is strictly necessary for a service the user explicitly asked for.
- German regulators (DSK) advise **not** to ask for consent where the exemption applies, so no banner when everything is exempt.
- Preference storage (theme, layout, progress the user deliberately created) is the standard example of exempt storage. Analytics and advertising are never exempt.

## The keys, one by one

| Key | Content | Why it is strictly necessary |
|---|---|---|
| `appearance.v1` | Chosen layout, theme and colours; an optional name for the start page (D-141) | Remembering what the visitor set |
| `academy.v1` | Lessons done, quiz scores, last step | The progress feature the visitor uses |
| `academy.guideSide` | Left or right position of the guide card | Remembering the visitor's choice |
| `research.trials` | Number of signals tested | Needed for the multiple-testing correction the visitor runs |
| `legal.ack` | That the visitor accepted the first-visit notice, and which version | Not showing the notice again |
| `access.code` | The owner access code, only if the owner entered it | Owner sign-in the owner requested |

None of these is sent to a server, except `access.code`, which is sent only to your own server to prove you are the owner.

## What the app does

- No cookies at all; no consent banner (correctly).
- **Legal → Browser storage** lists every key and has a **"Clear all data stored by this site"** button.

## What you must do

Do not add analytics, embedded videos, maps, social-media buttons or externally hosted fonts without first adding consent handling and updating the privacy policy.

## Sources

- § 25 TDDDG: https://externer-datenschutzbeauftragter-dresden.de/gesetze/en/tdddg/p-25
- ICO, exceptions for storage and access technologies: https://ico.org.uk/for-organisations/direct-marketing-and-privacy-and-electronic-communications/guidance-on-the-use-of-storage-and-access-technologies/what-are-the-exceptions/

## Update 2026-11-30 (D-094)

New entry: the engine's **IndexedDB** database (cache, saved strategies and portfolios, Binance's market list). Strictly necessary for features the visitor uses, so no consent banner. `access.code` is gone. Clearing site data in the Legal tab now stops the engine and deletes the database too ([[F-067 Clearing site data could not delete the engine's database|F-067]]).
