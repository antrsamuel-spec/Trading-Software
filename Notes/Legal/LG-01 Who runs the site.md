---
tags: [legal]
topic: LG-01
---

# LG-01 Who runs the site

Up: [[Legal Index]] · Group: A. The site and its operator · Previous: [[LG-00 Read this first - not legal advice|LG-00]] · Next: [[LG-02 Imprint (Impressum)|LG-02]]

> **In plain words:** every public website should say who is responsible for it. The app reads your details from one settings file, so nothing personal is written into the code.

## The rule

Website laws in the EU attach duties to the **provider** (the person or company responsible for the site): imprint ([[LG-02 Imprint (Impressum)]]), privacy-policy controller ([[LG-13 Privacy policy contents]]), contact for complaints. Without a named provider, none of these duties can be met.

## How it applies to this app

You run the server on your PC and the Vercel project under your account, so **you are the provider and the data controller**. No company stands between you and visitors.

## What the app does

- A settings file, `config/legal.toml`, holds your name, address, email, country and the governing law. The imprint, privacy policy and terms read from it.
- Empty fields show as "not provided yet", and you (on your own PC, or with the owner code) see a yellow reminder at the top of the Legal tab. Visitors never see the reminder text, only the missing fields.
- Nothing personal is written into the code or this vault by me: you fill the file in yourself.

## What you must do

Fill in `config/legal.toml` (name, postal address where you can be reached, email, country). See [[LG-35 Owner checklist]].

## Sources

- § 5 DDG and § 18 MStV (Germany), § 5 ECG and § 25 MedienG (Austria): see [[LG-02 Imprint (Impressum)]]
- GDPR Art. 4(7) (controller), Art. 13 (information to give)
