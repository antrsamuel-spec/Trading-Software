---
tags: [legal]
topic: LG-31
---

# LG-31 Hosting terms - Vercel and Tailscale

Up: [[Legal Index]] · Group: F. Regulation · Previous: [[LG-30 Making money from the site|LG-30]] · Next: [[LG-32 Public visitors - owner-only data and read-only|LG-32]]

> **In plain words:** Vercel's free plan and Tailscale Funnel are allowed for a personal, non-commercial site like this one, within their fair-use limits.

## Vercel (Hobby plan)

- Terms of Service: "You shall only use the Services under a Hobby plan for your personal or non-commercial use."
- Fair use guidelines: Hobby is "restricted to non-commercial personal use only"; commercial usage is "any Deployment that is used for the purpose of financial gain of anyone involved".
- The interface is a few static files, far inside the Hobby limits.

## Tailscale Funnel

- Free on personal plans; traffic limits apply; Tailscale's acceptable use policy forbids illegal content and abuse.
- Funnel exposes your PC's server to the internet, which is why [[LG-32 Public visitors - owner-only data and read-only]] matters.

## What you must do

Keep the site non-commercial, or move to Vercel Pro first.

## Sources

- Vercel fair use guidelines: https://vercel.com/docs/limits/fair-use-guidelines
- Vercel Terms of Service: https://vercel.com/terms
- Tailscale Funnel: https://tailscale.com/kb/1223/

## Update 2026-11-30 (D-094)

Tailscale is no longer part of the website. Vercel serves a static site of about 33 MB (the Python runtime is cached with long-lived headers); well within the Hobby plan's fair use. The project must build with access to the folder above `frontend/` (see [[Needs Owner]]).
