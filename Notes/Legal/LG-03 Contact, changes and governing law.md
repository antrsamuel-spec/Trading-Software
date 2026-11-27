---
tags: [legal]
topic: LG-03
---

# LG-03 Contact, changes and governing law

Up: [[Legal Index]] · Group: A. The site and its operator · Previous: [[LG-02 Imprint (Impressum)|LG-02]] · Next: [[LG-04 Terms of use|LG-04]]

> **In plain words:** the legal pages say how to contact you, which law applies, and that the pages can change, with the date of the current version.

## The rule

- Terms should state who the visitor is dealing with, how to reach them, which law applies and how changes are announced.
- For consumers in the EU, a choice of law cannot remove the protection of the consumer's own country (Rome I, Art. 6). The clause therefore says "your local mandatory consumer protection is not affected".
- Changes must not apply retroactively; a visible "last updated" date and version are standard.

## What the app does

- Every legal text shows **version and last-updated date**. The first-visit notice ([[LG-04 Terms of use]]) is shown again when the version changes.
- Governing law comes from `config/legal.toml` (default: the law of your country of residence).
- Contact: the email from `config/legal.toml`, shown in the imprint, privacy policy and terms.

## What you must do

Set `country` and `governing_law` in `config/legal.toml`. When you change a legal text, raise its version in the same file.

## Sources

- Regulation (EC) No 593/2008 (Rome I), Art. 6 (consumer contracts)
