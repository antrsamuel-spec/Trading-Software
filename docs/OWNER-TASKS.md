# What only the owner can do

> **In plain words:** the legal details, the web address and the name check. None of this is legal advice.

## 1. Imprint

Add in Vercel → project → Settings → Environment Variables (Production), and as lines in `.env` on your computer:

| Variable | Value |
|---|---|
| `IMPRINT_NAME` | your full legal name |
| `IMPRINT_ADDRESS` | street, postcode, town where letters reach you |
| `IMPRINT_COUNTRY` | for example Germany |
| `IMPRINT_EMAIL` | an address you read |
| `IMPRINT_RESPONSIBLE` | empty if it is you |

Vercel uses new variables from the next deployment on.

## 2. German duties to check

| Topic | Rule | Look at |
|---|---|---|
| Who runs the site | § 5 DDG (Digitale-Dienste-Gesetz); it applies to business-like services, so check whether a private free site is one | Legal → Imprint, `Notes/Legal/LG-02` |
| Responsible for journalistic content | § 18 (2) MStV; news headlines and teaching texts | the same page |
| Privacy notice | Art. 13 GDPR: who you are, purposes, legal basis, recipients, rights, complaint authority | Legal → Privacy |
| Storage on the visitor's device | § 25 TDDDG: consent unless strictly necessary | Legal → Browser storage |
| Processors | agreements with Supabase (you accepted it) and Vercel | `Notes/Legal/LG-15` |
| Financial content | research and teaching only, no recommendations (MAR Art. 20 covers investment recommendations) | `Notes/Legal/LG-28` |

## 3. Web address

Vercel: **Settings → General → Project Name**, save. Vercel's documentation: "You can rename a Vercel project in **Settings** > **General**", and `.vercel.app` addresses "are allocated on a first-come, first-served basis and cannot be reserved". Check under Settings → Domains which address the project has afterwards, and update the site address in Supabase (Authentication → URL configuration), or sign-in e-mails lead to the old one.

On 28 December 2026: `obrium.vercel.app` was taken; `obrium-terminal`, `obrium-app` and `obriumapp` answered "not found", which suggests they are free.

## 4. The name

Search the registers before relying on the name: [DPMAregister](https://register.dpma.de) and [EUIPO eSearch plus](https://euipo.europa.eu/eSearch/). Search also the web: `obrium.vercel.app` shows a Spanish app called "Obrium" (work reports and invoices for self-employed installers).
