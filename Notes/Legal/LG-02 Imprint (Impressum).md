---
tags: [legal]
topic: LG-02
---

# LG-02 Imprint (Impressum)

Up: [[Legal Index]] · Group: A. The site and its operator · Previous: [[LG-01 Who runs the site|LG-01]] · Next: [[LG-03 Contact, changes and governing law|LG-03]]

> **In plain words:** an imprint is a short page saying who runs the site and how to reach them. In Germany and Austria even many private sites need one.

## The rule

**Germany**
- § 5 DDG (formerly § 5 TMG) requires a full imprint for digital services offered *geschäftsmäßig* (in a business-like way, usually for payment). A free hobby site is generally outside § 5 DDG, but advertising income can be enough to bring it in.
- § 18 Abs. 1 MStV requires **name and address** for every service that is not purely personal or family-related. A public research tool open to anyone is not purely personal, so name and address are the safe minimum.
- § 18 Abs. 2 MStV adds a "person responsible for content" for journalistic-editorial content. The Academy is educational material rather than news, so this is not clearly required; naming yourself costs nothing.

**Austria**: § 25 MedienG requires a short disclosure (name, place of residence) for every website, including small private ones; § 5 ECG requires more for commercial services.

**Elsewhere**: most countries have no imprint duty, but naming a contact is good practice and needed for the privacy policy anyway.

## How it applies to this app

The site is public and not purely personal, so an imprint with at least name, postal address and an email address should be shown. A missing imprint is one of the most common grounds for warning letters (*Abmahnungen*) in Germany, usually from competitors; a non-commercial site is a much less likely target, but the fix is cheap.

## What the app does

- **Legal → Imprint** shows name, address, email and country from `config/legal.toml`, plus the person responsible for content (you, unless set otherwise).
- It is one click from every page (footer link "Imprint").
- Missing fields are marked; the owner sees a reminder.

## What you must do

- Fill in `config/legal.toml`. The address must be one where post reaches you (a P.O. box is generally not enough in Germany).
- If you do not want your home address public: a business address service (*Impressumsservice*) or a co-working address that forwards post is a common solution; check that it meets the rules in your country.

## Sources

- IHK Karlsruhe, Impressumspflichten: https://www.ihk.de/karlsruhe/fachthemen/recht/internetrecht/impressumspflichten-6266634
- LfK, Impressumspflicht: https://lfk.de/impressumspflicht
- WBS Legal, Impressum: https://www.wbs.legal/medienrecht/webseiten/impressum
