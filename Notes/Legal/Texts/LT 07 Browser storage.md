---
tags: [legal, legal-text]
legal_text: storage
source: frontend/src/legal/docs/07-storage.legal
---

# Browser storage

> **In plain words:** The site uses no cookies. These settings stay in your browser.

Up: [[Legal Texts Index]] · Previous: [[LT 06 Privacy policy|Privacy policy]] · Next: [[LT 08 Data sources|Data sources]]

*The exact text visitors see in the app's Legal tab. Values in «» come from `config/legal.toml`. Edit the source file, then run `node scripts/legal_texts.ts`.*

This site sets **no cookies**. It keeps a few settings in your browser's local storage so that the features you use remember your choices. This storage is strictly necessary for features you request, so no consent banner is needed (§ 25(2) TDDDG, Art. 5(3) ePrivacy Directive). Nothing here is used for tracking, analytics or advertising, and none of it is sent to anyone, with the single exception of the owner access code, which is sent only to this site's own server.

| Name | What it stores | Why |
|---|---|---|
| `appearance.v1` | Your layout, colour theme and custom colours | To keep the look you chose |
| `academy.v1` | Lessons completed, quiz scores, last step viewed | For the Academy's progress feature |
| `academy.guideSide` | Whether the lesson guide sits on the left or right | To keep your choice |
| `research.trials` | How many signals you tested in the Research tab | Needed for the statistical correction the Research tab applies |
| `legal.ack` | That you confirmed the first-visit notice, and its version | So the notice is not shown again |
| `access.code` | The owner access code, only if the site owner entered it | To keep the owner signed in on this device |

You can delete all of it at any time with the button below, or through your browser's settings ("Clear site data").
